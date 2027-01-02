# ربط وكيل حقيقي بالتطبيق (كريم — اليوتيوب)

الوكيل بيشتغل برّه التطبيق (على أي مكنة/سيرفر) وبيتكلم مع Firestore مباشرة بحساب Firebase Auth بتاعه.
مفيش سيرفر وسيط، مفيش خطة مدفوعة، ومفيش أي مفتاح سري في المستودع.

## اللي الوكيل بيعمله

1. يقرا كروته من `cards` (الأمر + القواعد).
2. يكتب حالة الكارت: `working` / `done` / `fix` (أو `new`)، ومعاها نص اللي اتعمل أو نص المشكلة ووقت التحديث.
3. بيدخل لوحده بحساب الوكيل (`karem.adam@elsherka.com`) → ID token → Firestore REST.
4. القواعد بتمنعه إنه يغيّر الأمر أو القواعد أو أي كارت مش بتاعه — بيقدر يكتب ٤ حقول بس: `status, agentNote, updatedAt, updatedBy`.

## الخطوات (٣ خطوات)

1. **حساب الوكيل**: موجود في Firebase Auth (`karem.adam@elsherka.com`) ومربوط بالوكيل «كريم» من شاشة الصلاحيات في التطبيق (صلاحية «كروت الوكيل» = قراءة وكتابة). الباسورد بيتحط في الفولت ومش بيتكتب في أي مستودع أو رسالة.
2. **السكربت**: انسخ `agent-bridge/agent.mjs` (Node 18+، من غير أي مكتبات) وحط الإيميل والباسورد في متغيرات بيئة:
   ```bash
   export AGENT_EMAIL="karem.adam@elsherka.com"
   export AGENT_PASSWORD="..."   # من الفولت، مش في الكود
   node agent.mjs whoami
   node agent.mjs cards
   node agent.mjs status <cardId> working "بشتغل على ٤ فيديوهات"
   node agent.mjs status <cardId> done "خلصت الأربعة، اللينكات في الدرايف"
   node agent.mjs status <cardId> fix "محتاج مراجعة: مفيش بريف للفيديو التاني"
   ```
3. **الأدمن** يفتح التطبيق ويلاقي الحالة اتغيّرت لحظيًا (شيب «شغال / تم التنفيذ / محتاج مراجعة») ونص «اللي اتعمل».

## الـ endpoints (Firestore REST v1)

المشروع: `majlis-codeai` — مفتاح الويب `AIzaSyDTCD3xFkfgqmgICMRgTK1uDrXF1DUy8pk` (ده مفتاح عام بيظهر في كود الموقع، مش سر؛ القواعد هي اللي بتحمي).

| الخطوة | الطلب |
| --- | --- |
| دخول | `POST https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=API_KEY` |
| قراءة مستند | `GET https://firestore.googleapis.com/v1/projects/majlis-codeai/databases/(default)/documents/{collection}/{id}` |
| استعلام | `POST .../documents:runQuery` |
| تعديل حقول | `PATCH .../documents/cards/{cardId}?updateMask.fieldPaths=status&updateMask.fieldPaths=agentNote&updateMask.fieldPaths=updatedAt&updateMask.fieldPaths=updatedBy` |

كل طلبات Firestore بعد الدخول بتحتاج هيدر: `Authorization: Bearer <idToken>` (التوكن صالح ساعة، والسكربت بيعمل دخول جديد كل تشغيل).

## شكل الـ payload

كتابة حالة كارت:

```json
{
  "fields": {
    "status":     { "stringValue": "done" },
    "agentNote":  { "stringValue": "خلصت ٤ فيديوهات، اللينكات في الدرايف" },
    "updatedAt":  { "integerValue": "1798888825355" },
    "updatedBy":  { "stringValue": "karem.adam@elsherka.com" }
  }
}
```

الحالات المسموحة: `new` (جديد) · `working` (شغال) · `done` (تم التنفيذ) · `fix` (محتاج مراجعة).

## مثال curl كامل

```bash
# ١) دخول → توكن
TOKEN=$(curl -s -X POST \
  "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=AIzaSyDTCD3xFkfgqmgICMRgTK1uDrXF1DUy8pk" \
  -H "content-type: application/json" \
  -d '{"email":"karem.adam@elsherka.com","password":"'"$AGENT_PASSWORD"'","returnSecureToken":true}' \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["idToken"])')

# ٢) قراءة كارت
curl -s \
  "https://firestore.googleapis.com/v1/projects/majlis-codeai/databases/(default)/documents/cards/CARD_ID" \
  -H "Authorization: Bearer $TOKEN"

# ٣) كتابة الحالة
curl -s -X PATCH \
  "https://firestore.googleapis.com/v1/projects/majlis-codeai/databases/(default)/documents/cards/CARD_ID?updateMask.fieldPaths=status&updateMask.fieldPaths=agentNote&updateMask.fieldPaths=updatedAt&updateMask.fieldPaths=updatedBy" \
  -H "Authorization: Bearer $TOKEN" -H "content-type: application/json" \
  -d '{"fields":{"status":{"stringValue":"working"},"agentNote":{"stringValue":"بدأت"},"updatedAt":{"integerValue":"'$(date +%s000)'"},"updatedBy":{"stringValue":"karem.adam@elsherka.com"}}}'
```

## قواعد الأمان المرتبطة (منشورة فعلاً)

```
match /agents/{a} {
  allow read: if isAdmin() || (approved() && (canAgent(a) || canSection(resource.data.get('sectionId',''))));
}
match /cards/{c} {
  allow read: if isAdmin() || (approved() && (canSection(...) || canAgentCards(resource.data.get('agentId',''))));
  allow update: if isAdmin() || (approved() && canAgentCardsWrite(resource.data.get('agentId','')) &&
    request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status','agentNote','updatedAt','updatedBy']) &&
    request.resource.data.status in ['new','working','done','fix']);
}
```

## قيود معروفة

- **استعلام الكروت**: القواعد بتستخدم `get()` على مستند الحساب، فـ Firestore بيرفض استعلام `list` على `cards` لحساب مش أدمن. الحل الحالي: الوكيل يقرا الكارت بالـ ID بتاعه (بيوصله من التطبيق أو من مستند الوكيل). لسه محتاج تحسين لو عايزين الوكيل يكتشف كروته لوحده.
- الوكيل مش بيقدر ينشئ كروت ولا يمسحها (ده شغل الأدمن في التطبيق).
- الباسوردات المخزنة نص صريح في مستند الوكيل (`loginPassword`) لازم تتشال وتتحول للفولت.

## أوامر إضافية (نسخة ٢)

```bash
node agent.mjs write <cardId> "نص هيظهر لإسلام جوه الكارت" "https://drive.google.com/..." "افتح الخطة"
node agent.mjs status-agent "شغال" "شغال على ٢ كارت"      # حالته اللي تظهر في الغرفة
node agent.mjs loop                                        # الحلقة الكاملة
```

`loop` بتعمل حاجتين:
- **كل ٥ ثواني**: بتقرا طلبات الوارد (`requests where toId == <حساب الوكيل>`) وبتطبع أي طلب جديد أو تغيّر حالته.
- **كل ٣٠ دقيقة**: بتحدّث حالة الوكيل في `agentStatus/{agentId}` وبتقرا كروته من جديد (فلو الأدمن غيّر الأمر أو القواعد، الوكيل يشوفها في الدورة اللي بعدها).

الحالة في الغرفة: `label` (شغال / جاهز / محتاج مراجعة) + `text` + `at`، وبتظهر لإسلام تحت الغرفة لحظيًا.
الكتابة في الكارت: `agentText` + `agentButton {label, url}` — القواعد بتسمح للوكيل يكتب الحقول دي بس، غيرها ممنوع.

## تحديث مهم: الكروت بقت جوه الوكيل

الكروت انتقلت من مجموعة `cards` العليا لمجموعة جوه كل وكيل: `agents/{agentId}/cards/{cardId}`.
ده بيخلي الصلاحية مبنية على المسار نفسه، فكريم يقدر يقرا ويكتب كروت وكيله بس من غير ما يشوف كروت حد تاني.

الأوامر زي ما هي (`cards` / `show` / `status` / `write`) — بس المسار الداخلي بقى `/agents/{agentId}/cards`.
```bash
curl -s "https://firestore.googleapis.com/v1/projects/majlis-codeai/databases/(default)/documents/agents/AGENT_ID/cards" \
  -H "Authorization: Bearer $TOKEN"
```

## الوكيل مش بيعمل كروت

إنشاء الكروت للأدمن بس. الوكيل بيقرا كارته ويكتب جواه: الحالة، النص اللي يظهر لإسلام، والزرار اللي بيحدده.

```bash
node agent.mjs write <cardId> "المشتركين: 142
المشاهدات: 17,682
ساعات المشاهدة: 81.9
أعلى فيديو: 4,900 مشاهدة" "https://www.youtube.com/@EslamAtefCodeAI" "افتح القناة"
```
كل رقم في سطر لوحده — التطبيق بيعرضهم سطور منفصلة.
