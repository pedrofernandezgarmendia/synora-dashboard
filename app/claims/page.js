import Link from 'next/link';
import { readDecisionDatabaseConfig } from '../api/claim-decisions/config';
import ClaimsWorkspace from './ClaimsWorkspace';
import styles from './Claims.module.css';

export const metadata = {
  title: 'Synora Claims | Consultation review',
  description: 'Review a synthetic consultation claim and reopen its saved decision.',
};

export default async function ClaimsPage({ searchParams }) {
  const { result } = await searchParams;
  const resultId = typeof result === 'string' ? result : '';
  const connected = Boolean(readDecisionDatabaseConfig() && process.env.SYNORA_LAB_ACCESS_KEY?.trim().length >= 32);

  return (
    <main className={styles.workspace}>
      <div className={styles.shell}>
        <header className={styles.topbar}>
          <Link href="/" className={styles.brand}>
            <span aria-hidden="true">◈</span> synora
          </Link>
          <nav aria-label="Synora workspaces">
            <Link href="/studio">Studio</Link>
            <Link href="/claims" aria-current="page">Claims</Link>
          </nav>
        </header>
        <div className={styles.intro}>
          <h1>Claims workspace</h1>
          <p>Review a synthetic consultation claim against the reimbursement checklist.</p>
        </div>
        <ClaimsWorkspace key={resultId} connected={connected} resultId={resultId} />
      </div>
    </main>
  );
}
