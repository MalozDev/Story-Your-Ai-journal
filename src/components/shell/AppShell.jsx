import BottomNav from './BottomNav';
import styles from './AppShell.module.css';

/** Frame for every signed-in page: the user's journal template + navigation. */
export default function AppShell({ theme, children, hideNav = false }) {
  return (
    <div className={styles.shell} data-theme={theme}>
      <main className={styles.main}>{children}</main>
      {!hideNav && <BottomNav />}
    </div>
  );
}
