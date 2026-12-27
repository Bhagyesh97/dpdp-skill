import { useState } from 'react';
import mixpanel from 'mixpanel-browser';

export default function Signup() {
  const [form, setForm] = useState({ email: '', phone: '', age: '' });
  async function submit() {
    if (form.age < 13) return alert('You must be 13 to use LearnKart');
    mixpanel.identify(form.email);
    localStorage.setItem('user', JSON.stringify(form));
    await fetch('/api/signup', { method: 'POST', body: JSON.stringify(form) });
  }
  return (
    <form onSubmit={submit}>
      <input name="email" onChange={e => setForm({ ...form, email: e.target.value })} />
      <label><input type="checkbox" defaultChecked /> Send me offers on WhatsApp</label>
      <p>By signing up you agree to our Terms and Privacy Policy.</p>
      <button>Create account</button>
    </form>
  );
}
