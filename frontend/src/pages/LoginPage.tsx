import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, LockKeyhole } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('vie.estudiantine@enset-media.ac.ma');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch {
      setError('Identifiants invalides. Vérifiez votre adresse et votre mot de passe.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-aside">
        <div className="login-brand"><span className="brand-mark">E</span><span>ENSET<br />Mohammedia</span></div>
        <div className="login-aside-copy">
          <p className="eyebrow">Vie estudiantine · 2026</p>
          <h1>Les idées prennent vie ici.</h1>
          <p>Un espace commun pour les associations, les activités et celles et ceux qui les font avancer.</p>
        </div>
        <div className="login-aside-foot">École Normale Supérieure de l'Enseignement Technique</div>
      </div>

      <section className="login-panel" aria-labelledby="login-title">
        <div className="login-panel-inner">
          <div className="login-icon"><LockKeyhole size={21} /></div>
          <p className="eyebrow">Espace de gestion</p>
          <h2 id="login-title">Ravi de vous revoir.</h2>
          <p className="login-intro">Connectez-vous avec votre compte institutionnel.</p>

          {error && <div className="form-error" role="alert">{error}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            <label htmlFor="email">Email institutionnel</label>
            <input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <label htmlFor="password">Mot de passe</label>
            <input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button type="submit" disabled={submitting} className="primary-button login-submit">
              <span>{submitting ? 'Connexion…' : 'Se connecter'}</span><ArrowRight size={17} />
            </button>
          </form>
          <p className="login-hint">Les comptes de démonstration sont listés dans le README. Leur mot de passe est configuré localement.</p>
        </div>
      </section>
    </main>
  );
}
