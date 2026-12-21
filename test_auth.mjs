import http from 'http';

const data = JSON.stringify({ password: 'duapuluhsatu' });

const options = {
  hostname: 'saham-view-phf6-gjr64dbpg-bobi25.vercel.app',
  path: '/api/auth/verify-password',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
};

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => { body += chunk; });
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Headers:', JSON.stringify(res.headers));
    console.log('Body:', body);
  });
});

req.write(data);
req.end();