// تركيب صور وكلاء آسر
import { readFileSync } from 'node:fs';

const API_KEY = 'AIzaSyDTCD3xFkfgqmgICMRgTK1uDrXF1DUy8pk';
const B = 'https://firestore.googleapis.com/v1/projects/majlis-codeai/databases/(default)/documents';
const PW = readFileSync('/home/sandbox/.vault/karem-adam-elsherka-com-000ff1/password', 'utf8').trim();

const IDS = ['agmostafa01', 'aglaila01', 'agziad01', 'agyasmin01', 'agmaryam01', 'agmohamed01', 'agahmed01', 'agfady01', 'agkhaled01', 'agibrahim01'];

const karem = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: 'karem.adam@elsherka.com', password: PW, returnSecureToken: true })
})).json();
if (!karem.idToken) { console.log('signin failed'); process.exit(1); }
const H = { authorization: 'Bearer ' + karem.idToken, 'content-type': 'application/json' };

for (const id of IDS) {
  const uri = readFileSync(`/tmp/uri_${id}.txt`, 'utf8').trim();
  const res = await fetch(`${B}/agents/${id}?updateMask.fieldPaths=photo`, {
    method: 'PATCH', headers: H, body: JSON.stringify({ fields: { photo: { stringValue: uri } } })
  });
  const v = await (await fetch(`${B}/agents/${id}`, { headers: { authorization: 'Bearer ' + karem.idToken } })).json();
  const len = v.fields && v.fields.photo && v.fields.photo.stringValue ? v.fields.photo.stringValue.length : 0;
  console.log(id, 'patch', res.status, '| photo chars:', len);
}
