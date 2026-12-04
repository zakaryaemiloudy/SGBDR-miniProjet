import { useEffect, useState } from 'react';
import api from '../api/client';
import type { DashboardStat } from '../types';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, Award, CircleCheck, Wallet } from 'lucide-react';

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStat[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<DashboardStat[]>('/clubs/dashboard')
      .then((response) => setStats(response.data))
      .catch(() => setError('Les statistiques sont momentanément indisponibles.'));
  }, []);

  const totalRealisees = stats.reduce((total, stat) => total + Number(stat.activites_realisees), 0);
  const totalEnAttente = stats.reduce((total, stat) => total + Number(stat.activites_en_attente), 0);
  const totalPrix = stats.reduce((total, stat) => total + Number(stat.nb_activites_primees), 0);
  const totalBudget = stats.reduce((total, stat) => total + Number(stat.total_budget_depense), 0);
  const metrics = [
    { label: 'Activités réalisées', value: totalRealisees, icon: CircleCheck, tone: 'green' },
    { label: 'En attente', value: totalEnAttente, icon: Activity, tone: 'amber' },
    { label: 'Activités primées', value: totalPrix, icon: Award, tone: 'blue' },
    { label: 'Budget réel cumulé', value: `${totalBudget.toLocaleString('fr-FR')} MAD`, icon: Wallet, tone: 'coral' },
  ];

  return (
    <div className="page-content">
      <header className="page-header">
        <div><p className="eyebrow">Vue d'ensemble</p><h1>Tableau de bord</h1><p className="page-description">L'activité des clubs et associations, en un regard.</p></div>
        <span className="header-date">ENSET · Mohammedia</span>
      </header>

      {error && <div className="inline-error" role="alert">{error}</div>}

      <section className="metric-grid" aria-label="Indicateurs clés">
        {metrics.map(({ label, value, icon: Icon, tone }) => (
          <article className="metric-card" key={label}>
            <div className={`metric-icon ${tone}`}><Icon size={19} /></div>
            <p>{label}</p>
            <strong>{value}</strong>
          </article>
        ))}
      </section>

      <section className="dashboard-section chart-section">
        <div className="section-heading"><div><p className="eyebrow">Comparatif</p><h2>Activités par entité</h2></div><span className="section-note">ADE & clubs</span></div>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats} margin={{ top: 10, right: 12, bottom: 0, left: -18 }} barGap={5}>
              <CartesianGrid stroke="#e8ece8" vertical={false} />
              <XAxis dataKey="sigle" axisLine={false} tickLine={false} tick={{ fill: '#69746f', fontSize: 12 }} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#89928e', fontSize: 11 }} />
              <Tooltip cursor={{ fill: '#f4f6f3' }} />
              <Bar dataKey="total_activites" name="Proposées" fill="#2a7462" radius={[4, 4, 0, 0]} />
              <Bar dataKey="activites_realisees" name="Réalisées" fill="#e6a14a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="dashboard-section table-section">
        <div className="section-heading"><div><p className="eyebrow">Suivi détaillé</p><h2>Clubs & associations</h2></div><span className="section-note">{stats.length} entité{stats.length !== 1 ? 's' : ''}</span></div>
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Entité</th><th>Parrain / Marraine</th><th>Proposées</th><th>Validées</th><th>Réalisées</th><th>Prix</th></tr></thead>
            <tbody>
              {stats.map((row) => (
                <tr key={row.id_club}>
                  <td><strong>{row.nom_club}</strong><span className="table-subtitle">{row.sigle}</span></td>
                  <td>{row.parrain_marraine || '—'}</td>
                  <td>{row.total_activites}</td><td>{row.activites_validees}</td>
                  <td><span className="number-highlight">{row.activites_realisees}</span></td><td>{row.nb_activites_primees}</td>
                </tr>
              ))}
              {stats.length === 0 && <tr><td className="empty-cell" colSpan={6}>{error ? 'Données non chargées' : 'Aucune statistique à afficher pour le moment.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
