import { Link } from 'react-router-dom';
import { RETENTION } from '@/config/legal';
import { site } from '@/config/site';
import { LegalPage } from './LegalPage';

// Keep this page in step with the code: if you start collecting something new, add it here.
export default function Privacy() {
  const contact = `https://github.com/${site.maintainer}`;
  return (
    <LegalPage title="Privacy policy">
      <p>
        {site.name} is a learning platform used by individual learners, teachers, parents and organisations such as
        schools and companies. Some learners are children. This policy explains what we collect, why, how long we
        keep it, and what you can do about it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account:</strong> your name, email address and a one-way hash of your password (we never store the password itself).</li>
        <li><strong>Profile (optional):</strong> a short bio and a link to a profile picture, if you add them.</li>
        <li><strong>Learning records:</strong> the courses you enrol in, your lesson progress and completion.</li>
        <li><strong>Teaching:</strong> courses you create, and your application to teach (including what you wrote in it).</li>
        <li><strong>Organisations:</strong> which organisations you belong to and your role there, and invitations you send or receive.</li>
        <li><strong>Security records:</strong> your sign-ins (time, IP address, browser), active sessions, and a log of security-relevant actions such as changing roles or publishing courses.</li>
      </ul>
      <p>We don&apos;t collect payment details, home addresses or phone numbers, and we don&apos;t sell or rent personal data or use it for advertising.</p>

      <h2>Why we use it</h2>
      <ul>
        <li>To run your account and the courses you take or teach.</li>
        <li>To let organisations manage their own members and private courses. Your organisation&apos;s owners and admins can see your membership and your progress in that organisation&apos;s courses.</li>
        <li>To keep accounts safe: detecting suspicious sign-ins, limiting repeated attempts, and investigating abuse.</li>
        <li>To send emails you need: verifying your address, resetting your password, and organisation invitations.</li>
      </ul>

      <h2>Cookies and browser storage</h2>
      <p>
        We use two strictly necessary cookies to keep you signed in (a short-lived access cookie and a refresh cookie).
        They can&apos;t be read by scripts on the page. We also store a few preferences in your browser, such as the
        organisation you last selected. We don&apos;t use advertising or analytics cookies.
      </p>

      <h2>Who else processes it</h2>
      <ul>
        <li><strong>Hosting and database:</strong> our application and database providers store the data on our behalf.</li>
        <li><strong>Email delivery:</strong> an email provider sends verification, reset and invitation emails.</li>
        <li><strong>Video:</strong> lessons hosted on YouTube are embedded in privacy-enhanced mode (youtube-nocookie.com); YouTube&apos;s own policy applies when you play them.</li>
        <li><strong>GitHub:</strong> the home page loads public project statistics from GitHub&apos;s API, which sees your IP address.</li>
      </ul>

      <h2>How long we keep it</h2>
      <ul>
        <li>Sign-in history: {RETENTION.loginHistoryDays} days.</li>
        <li>Security and audit log: {RETENTION.auditLogDays} days.</li>
        <li>Sessions: until you sign out or they expire.</li>
        <li>Everything else: while your account exists. When you delete your account we remove it as described below.</li>
      </ul>

      <h2>Your rights</h2>
      <ul>
        <li><strong>See and download your data:</strong> Settings → Privacy → Download my data gives you a copy in a machine-readable format (JSON).</li>
        <li><strong>Correct it:</strong> edit your name and profile in Settings → Profile.</li>
        <li>
          <strong>Delete your account:</strong> Settings → Privacy → Delete my account. We immediately remove your name,
          email, profile, sign-in history, sessions, notes and teaching applications, and you leave every organisation.
          Courses you published and your past enrolments stay, attributed to &quot;Deleted user&quot;, so other people&apos;s
          records and the organisation&apos;s history stay intact. Security log entries are kept for their retention period.
          If you are the last owner of an organisation, you need to hand it over first.
        </li>
      </ul>

      <h2>Children</h2>
      <p>
        Learners under 18 may use {site.name} only with the consent of a parent or guardian, or through a school or
        organisation that has obtained that consent. A parent or guardian can ask us to see, correct or delete a
        child&apos;s data.
      </p>

      <h2>Security</h2>
      <p>
        Passwords are hashed, sessions can be revoked, and access to organisation data is checked on the server for
        every request. If you find a security problem, please report it privately as described in our security policy.
      </p>

      <h2>Contact and changes</h2>
      <p>
        Questions or requests: contact the maintainer via <a href={contact}>{contact}</a>. If we change this policy
        materially, we&apos;ll update the version above and ask you to agree again where the law requires it.
        See also the <Link to="/terms">terms of service</Link>.
      </p>
    </LegalPage>
  );
}
