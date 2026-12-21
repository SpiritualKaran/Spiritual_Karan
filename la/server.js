const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'le_data');
const INDEX_FILE = path.join(ROOT_DIR, 'index.html');

// Ensure le_data directory exists on startup
fs.mkdirSync(DATA_DIR, { recursive: true });

const CSV_HEADERS = [
    'Timestamp',
    'Download Format',
    'Filename',
    'Label Template',
    'QR Mode',
    'QR Date',
    'QR Content',
    'Manual QR Text',
    'Custom Logo Used',
    'Order No.',
    'Lot Number',
    'Consignee Name',
    'Destination',
    'Adv Brand Name',
    'Adv Tagline',
    'Adv Dispatch Badge',
    'Adv Dispatched Date',
    'Adv PKG',
    'Adv From Name',
    'Adv From Address',
    'Adv From Tel',
    'Adv To Name',
    'Adv To Address',
    'Adv To Phone',
    'Adv Delivery Note',
    'Adv Order ID',
    'Adv Dispatch ID',
    'Adv Carrier',
    'Adv Weight',
    'Adv Service Type',
    'Adv Payment',
    'Adv Barcode',
    'Adv Tracking',
    'Adv Hub',
    'Adv Zone',
    'Adv Instructions',
    'Adv Footer Note'
];

function getTodayDateString(now = new Date()) {
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function getLocalTimestamp(now = new Date()) {
    const datePart = getTodayDateString(now);
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${datePart} ${hh}:${min}:${ss}`;
}

function escapeCsvCell(value) {
    const str = String(value ?? '').replace(/\r?\n/g, ' | ');
    if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function buildCsvRow(payload) {
    const adv = payload.adv || {};
    const values = [
        getLocalTimestamp(),
        payload.downloadFormat || '',
        payload.filename || '',
        payload.labelTemplate || '',
        payload.qrMode || '',
        payload.qrDate || '',
        payload.qrContent || '',
        payload.manualQrText || '',
        payload.customLogoUsed ? 'Yes' : 'No',
        payload.orderNo || '',
        payload.lotNumber || '',
        payload.consignee || '',
        payload.destination || '',
        adv.brandName || '',
        adv.tagline || '',
        adv.badgeTitle || '',
        adv.dispatchedDate || '',
        adv.pkg || '',
        adv.fromName || '',
        adv.fromAddress || '',
        adv.fromTel || '',
        adv.toName || '',
        adv.toAddress || '',
        adv.toPhone || '',
        adv.deliveryNote || '',
        adv.orderId || '',
        adv.dispatchId || '',
        adv.carrier || '',
        adv.weight || '',
        adv.serviceType || '',
        adv.payment || '',
        adv.barcode || '',
        adv.tracking || '',
        adv.hub || '',
        adv.zone || '',
        adv.instructions || '',
        adv.footerNote || ''
    ];
    return values.map(escapeCsvCell).join(',') + '\r\n';
}

function appendLabelRecordToDailyCsv(payload) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const dateStr = getTodayDateString();
    const csvFileName = `${dateStr}.csv`;
    const csvFilePath = path.join(DATA_DIR, csvFileName);

    const fileExists = fs.existsSync(csvFilePath);
    if (!fileExists) {
        // UTF-8 BOM + Header row for clean Excel compatibility
        const headerLine = '\uFEFF' + CSV_HEADERS.map(escapeCsvCell).join(',') + '\r\n';
        fs.writeFileSync(csvFilePath, headerLine, 'utf8');
    }

    const rowLine = buildCsvRow(payload);
    fs.appendFileSync(csvFilePath, rowLine, 'utf8');
    return { csvFileName, csvFilePath };
}

function sendJson(res, statusCode, data) {
    const body = JSON.stringify(data);
    res.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end(body);
}

const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (req.method === 'OPTIONS') {
        res.writeHead(204, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        });
        res.end();
        return;
    }

    if (req.method === 'GET' && (reqUrl.pathname === '/' || reqUrl.pathname === '/index.html')) {
        fs.readFile(INDEX_FILE, 'utf8', (err, html) => {
            if (err) {
                res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end('Error loading index.html');
                return;
            }
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(html);
        });
        return;
    }

    if (req.method === 'GET' && reqUrl.pathname === '/api/health') {
        sendJson(res, 200, { ok: true, dataDir: 'le_data', date: getTodayDateString() });
        return;
    }

    if (req.method === 'POST' && reqUrl.pathname === '/api/save-label') {
        let body = '';
        req.on('data', (chunk) => {
            body += chunk;
            if (body.length > 1024 * 1024) {
                req.destroy();
            }
        });

        req.on('end', () => {
            try {
                const payload = JSON.parse(body || '{}');
                const result = appendLabelRecordToDailyCsv(payload);
                sendJson(res, 200, {
                    ok: true,
                    file: `le_data/${result.csvFileName}`
                });
            } catch (err) {
                sendJson(res, 400, {
                    ok: false,
                    error: err.message || 'Invalid JSON payload'
                });
            }
        });
        return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
});

server.listen(PORT, () => {
    console.log(`Myloggo Dispatch Label Studio running at http://localhost:${PORT}`);
    console.log(`Daily CSV sheets will be saved in: ${DATA_DIR}`);
});
