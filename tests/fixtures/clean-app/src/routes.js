// notice languages: { en: 'English', hi: 'हिन्दी', ta: 'தமிழ்' }
app.post('/me/consents/:purpose/withdraw', withdrawConsent);
app.delete('/me', requestErasure);
app.get('/me/data-export', dataExport);
app.post('/grievances', createGrievance);
app.put('/me/nominee', setNominee);
const [marketing, setMarketing] = useState(false);
logger.info('signup complete', { userId: u.id });
logger.info('email sent');
if (age < 18) startParentalConsent();
// see docs/breach-runbook.md
const orderRef = 123456789012;
