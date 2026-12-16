import Dashboard from './Dashboard';
import GroqBriefing from './GroqBriefing';
import Link from 'next/link';
import styles from './StudioLaunch.module.css';

export default function Page() {
  return (
    <>
      <Link href="/studio" className={styles.link}><strong>Synora Studio ↗</strong><span>Open the interactive financial simulator</span></Link>
      <Link href="/claims" className={styles.link}><strong>Synora Claims ↗</strong><span>Review a demo claim</span></Link>
      <Dashboard />
      <GroqBriefing />
    </>
  );
}
