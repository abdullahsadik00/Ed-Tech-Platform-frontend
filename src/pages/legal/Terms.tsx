import { Link } from 'react-router-dom';
import { site } from '@/config/site';
import { LegalPage } from './LegalPage';

export default function Terms() {
  return (
    <LegalPage title="Terms of service">
      <p>By creating an account on {site.name} you agree to these terms and to our <Link to="/privacy">privacy policy</Link>.</p>

      <h2>Your account</h2>
      <ul>
        <li>Give accurate details and keep your password to yourself. You&apos;re responsible for what happens under your account.</li>
        <li>If you are under 18, you need a parent or guardian&apos;s permission, or to join through a school or organisation that has it.</li>
        <li>You can delete your account at any time from Settings → Privacy.</li>
      </ul>

      <h2>Teaching on {site.name}</h2>
      <ul>
        <li>Anyone can apply to teach; our team reviews applications.</li>
        <li>You must have the right to publish everything in your courses, including videos and documents you link to.</li>
        <li>You keep ownership of your content. You allow {site.name} to host and show it to the learners you publish it to.</li>
      </ul>

      <h2>Organisations</h2>
      <p>
        Organisation owners and admins control who joins their organisation and can see members&apos; progress in that
        organisation&apos;s courses. They are responsible for having permission to invite their members, including
        consent for children.
      </p>

      <h2>Acceptable use</h2>
      <ul>
        <li>Don&apos;t upload or link to unlawful, harmful or infringing material, or content that targets children inappropriately.</li>
        <li>Don&apos;t try to access other people&apos;s accounts or organisations, or disrupt the service.</li>
        <li>Report security problems privately, as our security policy describes.</li>
      </ul>
      <p>We may remove content or suspend accounts that break these rules.</p>

      <h2>The service</h2>
      <p>
        {site.name} is open-source software provided as is. We work to keep it available and secure but can&apos;t
        promise it will always be error-free. Paid courses and payments are not available yet.
      </p>

      <h2>Changes</h2>
      <p>If we change these terms materially, we&apos;ll update the version above and ask you to agree again.</p>
    </LegalPage>
  );
}
