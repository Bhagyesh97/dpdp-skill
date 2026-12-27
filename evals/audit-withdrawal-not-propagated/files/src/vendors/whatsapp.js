const base = process.env.WA_BASE_URL;
const post = (path, body) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

export const wa = {
  syncContactList: (list, phones) => post('/lists/' + list + '/add', { phones }),   // adds; the vendor keeps numbers already on the list
  removeFromList: (list, phone) => post('/lists/' + list + '/remove', { phone }),
  sendTemplateToList: (list, templateId) => post('/lists/' + list + '/send', { templateId }),
  sendTemplate: (phone, templateId, vars) => post('/messages', { phone, templateId, vars }),
};
