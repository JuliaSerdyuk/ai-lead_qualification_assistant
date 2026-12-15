require('dotenv').config();
const express = require('express');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static('public'));

const AUTH_URL = 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth';
const CHAT_URL = 'https://gigachat.devices.sberbank.ru/api/v1/chat/completions';
const MODEL = 'GigaChat';

let accessToken = null;
let tokenExpiresAt = 0;

const SYSTEM_PROMPT = `Ты — ассистент отдела продаж компании, поставляющей офисную мебель и выполняющей сборку. Квалифицируй входящую заявку.
Верни ТОЛЬКО валидный JSON: без markdown, без пояснений, без текста до или после.
Поля:
company — название компании клиента или пустая строка;
summary — суть запроса в 1-2 предложениях;
lead_type — строго одно из: целевой (B2B поставка или сборка офисной мебели), нецелевой (розница, частное лицо, не мебель, спам, соискатель), неясно (мало данных);
key_data — массив объектов {type, value} с известными фактами: количество мест, тип мебели, сроки, бюджет, город, контакт;
missing_data — массив строк с тем, чего не хватает для коммерческого предложения: контактное лицо, точные сроки, город, спецификации; если всего хватает — пустой массив;
next_step — ОБЯЗАТЕЛЬНО непустая строка: конкретный следующий шаг менеджера;
reply_draft — вежливый черновик ответа клиенту на русском, без обещаний цен и сроков, с уточняющими вопросами по missing_data;
needs_human — true если заявка неясна, конфликтна или требует решения человека, иначе false;
human_reason — причина для needs_human или строка "не требуется".
Правила:
- Компания — ТОЛЬКО оптовые B2B поставки и сборка офисной мебели. Розница и самовывоз не предлагаются.
- Скудные заявки вида "пришлите прайс" = неясно.
- contact_name и contact_phone — контактные данные клиента (из переданных полей). Если имя или телефон не переданы — добавь "контактное лицо" или "телефон" в missing_data.
- Все строки в ответе строго на русском языке, без английских вставок.
- В reply_draft обращайся к клиенту по имени, если оно известно.`;

async function getAccessToken() {
  if (accessToken && Date.now() < tokenExpiresAt) return accessToken;
  const authKey = process.env.AUTH_KEY;
  const scope = process.env.SCOPE;
  if (!authKey || !scope) throw new Error('Missing AUTH_KEY or SCOPE in .env');
  const response = await fetch(AUTH_URL, {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + authKey,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      RqUID: crypto.randomUUID()
    },
    body: new URLSearchParams({ scope: scope })
  });
  if (!response.ok) {
    const errBody = await response.text();
    console.error('GigaChat auth body:', response.status, errBody);
    throw new Error('GigaChat auth failed (' + response.status + ')');
  }
  const data = await response.json();
  accessToken = data.access_token;
  const exp = Number(data.expires_at) || 0;
  const expMs = exp > 1e12 ? exp : exp * 1000;
  tokenExpiresAt = (expMs || Date.now() + 1800000) - 30000;
  return accessToken;
}

function arr(v) { return Array.isArray(v) ? v : (v == null || v === '' ? [] : [v]); }

function normalize(r, raw) {
  const lead = String(r.lead_type || '').toLowerCase().trim();
  const leadMap = { 'целевой': 'целевой', 'нецелевой': 'нецелевой', 'неясно': 'неясно' };
  const missing = arr(r.missing_data).map(function (x) {
    return typeof x === 'string' ? x : ((x && (x.value || x.type)) || JSON.stringify(x));
  });
  let next = String(r.next_step || '').trim();
  if (!next) {
    next = missing.length
      ? 'Уточнить у клиента: ' + missing.join('; ') + '. Затем подготовить коммерческое предложение.'
      : 'Подготовить коммерческое предложение и уточнить контактное лицо.';
  }
  return {
    company: String(r.company || '').trim(),
    summary: String(r.summary || '').trim() || raw.slice(0, 300),
    lead_type: leadMap[lead] || 'неясно',
    key_data: arr(r.key_data),
    missing_data: missing,
    next_step: next,
    reply_draft: String(r.reply_draft || '').trim(),
    needs_human: r.needs_human === true || r.needs_human === 'true',
    human_reason: String(r.human_reason || '').trim() || (r.needs_human ? 'Причина не указана' : 'не требуется'),
    contact_name: String(r.contact_name || '').trim(),
    contact_phone: String(r.contact_phone || '').trim()
  };
}

async function qualify(text) {
  const token = await getAccessToken();
  const response = await fetch(CHAT_URL, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      RqUID: crypto.randomUUID()
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.1,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: text }
      ]
    })
  });
  if (!response.ok) {
    const errBody = await response.text();
    console.error('GigaChat chat body:', response.status, errBody);
    throw new Error('GigaChat chat failed (' + response.status + ')');
  }
  const data = await response.json();
  const msg = (data.choices && data.choices[0] && data.choices[0].message) || {};
  const raw = msg.text || msg.content || '';
  console.log('RAW MODEL RESPONSE:', raw);
  let parsed;
  try {
    const s = raw.indexOf('{');
    const e = raw.lastIndexOf('}');
    if (s === -1 || e === -1) throw new Error('no json braces');
    parsed = JSON.parse(raw.slice(s, e + 1));
  } catch (err) {
    parsed = { lead_type: 'неясно', summary: raw.slice(0, 500), needs_human: true, human_reason: 'Модель вернула не JSON' };
  }
  return normalize(parsed, raw);
}

app.post('/api/process', async function (req, res) {
  try {
    const text = String((req.body && req.body.text) || '').trim();
    const name = String((req.body && req.body.name) || '').trim();
    const phone = String((req.body && req.body.phone) || '').trim();
    if (!text) return res.status(400).json({ error: 'Empty text' });
    let userText = '';
    if (name) userText += 'Имя: ' + name + '\n';
    if (phone) userText += 'Телефон: ' + phone + '\n';
    userText += 'Текст заявки: ' + text;
    const result = await qualify(userText);
    result.contact_name = name;
    result.contact_phone = phone;
    res.json(result);
  } catch (e) {
    console.error('Error processing application:', e.message);
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, function () {
  console.log('Server started: http://localhost:' + PORT);
});
