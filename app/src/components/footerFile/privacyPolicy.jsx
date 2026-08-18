import React, { useState } from "react";
import { Link } from "react-router-dom";
import Logo from "../../assets/loading-logo.png";

// CheckUpdate — Privacy Policy
// Colors:
// Primary Accent Red:  #ba0014
// Secondary/Alert Red: #dc2626
// Dark Mode Background: #0a0505 / #0f1113
// Light Mode Background: #ffffff

export default function PrivacyPolicy() {
  const [dark, setDark] = useState(true);

  const bg = dark ? "#0a0505" : "#ffffff";
  const bgAlt = dark ? "#0f1113" : "#f8f8f8";
  const text = dark ? "#f5f1f1" : "#1a1a1a";
  const subtext = dark ? "#c9bcbc" : "#4b4b4b";
  const border = dark ? "rgba(220,38,38,0.25)" : "rgba(186,0,20,0.15)";

  const cookieTable = [
    { provider: "Google Analytics", name: "_ga, _gid, _gat", purpose: "Measures website traffic, visitor behaviour, and audience engagement statistics", category: "Analytics", duration: "2 years / Session" },
    { provider: "CheckUpdate (Essential)", name: "session_id, csrf_token", purpose: "Maintains user sessions, ensures secure page navigation, and prevents cross-site request forgery", category: "Essential", duration: "Session" },
    { provider: "CheckUpdate (Functional)", name: "user_pref, lang_setting", purpose: "Stores user preferences such as language selection, theme choices, and content display settings", category: "Functional", duration: "12 months" },
    { provider: "Google Ads / DoubleClick", name: "IDE, NID", purpose: "Delivers personalised advertisements, measures ad performance, and frequency capping", category: "Advertising", duration: "13 months" },
    { provider: "Mailchimp / Newsletter Platform", name: "mc_session, mc_cid", purpose: "Tracks newsletter subscription status and email campaign engagement for communication purposes", category: "Functional", duration: "Session / 30 days" },
    { provider: "Meta Pixel (Facebook)", name: "_fbp, fr", purpose: "Enables social sharing, audience targeting, and measurement of advertising effectiveness on Meta platforms", category: "Advertising", duration: "3 months" },
    { provider: "Hotjar", name: "_hjid, _hjSession", purpose: "Records anonymised user interaction patterns to support website usability research and improvement", category: "Analytics", duration: "12 months / Session" },
    { provider: "Cloudflare", name: "__cflb, cf_clearance", purpose: "Protects the website from malicious traffic, bot activity, and denial-of-service attacks", category: "Essential", duration: "Session / 1 year" },
  ];

  const sections = [
    {
      n: "1",
      title: "Introduction and Who We Are",
      body: [
        `Welcome to CheckUpdate. We are a modern digital news, media, and entertainment platform dedicated to delivering accurate, timely, engaging, and culturally relevant content to audiences in Nigeria, across Africa, and around the world. Through our website, newsletters, social media channels, mobile platforms, and any future digital products or services, CheckUpdate brings you breaking news, investigative journalism, political analysis, business insights, technology trends, entertainment coverage, lifestyle content, career opportunities, and human-interest stories that matter to communities locally and globally.`,
        `At CheckUpdate, we are committed to being more than a source of news. We are a catalyst for connection, creativity, and positive change — a community-driven platform built on the principles of authentic storytelling, responsible journalism, and meaningful digital experiences. Our mission is to inform, inspire, and empower individuals who see the world not only as it is today, but as what it has the potential to become.`,
        `We take your privacy seriously. This Privacy Policy explains who we are, what personal information we collect about you, how we use and protect that information, with whom we may share it, and what rights you have in relation to your personal data. This Policy applies whenever you interact with CheckUpdate through any of our platforms, services, or digital channels.`,
        `By accessing or using CheckUpdate's services, you acknowledge that you have read and understood this Privacy Policy. If you do not agree with the terms set out herein, please discontinue use of our platforms.`,
      ],
    },
    {
      n: "2",
      title: "Personal Information We Collect",
      body: [
        `CheckUpdate collects personal information to provide you with the best possible digital news and media experience. The types of personal information we may collect include, but are not limited to:`,
      ],
      sub: [
        {
          n: "2.1",
          title: "Information You Provide Directly",
          list: [
            `Full name and contact details, including email address and telephone number, where voluntarily submitted`,
            `Newsletter subscription information, including your email address and content preferences`,
            `User-generated content such as comments, feedback, forum contributions, letters to the editor, or any information submitted through interactive features on our platforms`,
            `Information submitted through contact forms, reader surveys, competition entries, or correspondence with our editorial or customer support teams`,
            `Account registration details where applicable, including usernames and passwords`,
          ],
        },
        {
          n: "2.2",
          title: "Information Collected Automatically",
          body: [
            `When you visit or interact with our digital platforms, we may automatically collect certain technical and behavioural information through cookies, web beacons, pixels, and similar tracking technologies, including:`,
          ],
          list: [
            `Internet Protocol (IP) addresses and approximate geolocation data, where permitted under applicable law`,
            `Device identifiers, including device type, model, and unique identifiers`,
            `Browser type, version, and operating system information`,
            `Pages viewed, content interacted with, time spent on pages, and navigation paths`,
            `Referral source information, including the website or platform from which you arrived at CheckUpdate`,
            `Audience engagement data, including click-through rates, scroll depth, and content interaction metrics`,
            `Advertising interaction data, where applicable`,
          ],
        },
        {
          n: "2.3",
          title: "Information from Trusted Third-Party Sources",
          body: [
            `In certain circumstances, we may receive personal information about you from trusted third-party partners, including advertising technology providers, social media platforms, analytics services, and subscription management tools, where such sharing is permitted under applicable law and consistent with your privacy preferences as expressed to those third parties.`,
          ],
        },
      ],
    },
    {
      n: "3",
      title: "How We Use Personal Information",
      body: [
        `CheckUpdate processes personal information only for legitimate purposes that are clearly connected to the delivery, maintenance, and improvement of our services. We use personal information for the following purposes:`,
      ],
      list: [
        `To publish, curate, and continuously improve our news, media, and entertainment content offerings`,
        `To personalise your experience on our platforms, including tailoring content recommendations and notifications based on your interests and reading behaviour`,
        `To manage your newsletter subscription, deliver email communications, and ensure you receive the content categories you have opted into`,
        `To respond to your enquiries, feedback, and correspondence in a timely and effective manner`,
        `To conduct audience analysis and understand how our content is consumed, enabling us to make data-driven editorial and strategic decisions`,
        `To measure, monitor, and improve the performance, speed, and functionality of our website and digital platforms`,
        `To deliver advertisements, sponsored content, and marketing campaigns, including interest-based advertising, where applicable and where you have not opted out`,
        `To detect, investigate, and prevent fraudulent activity, unauthorised access, and misuse of our platforms`,
        `To protect the security, integrity, and availability of our digital infrastructure and services`,
        `To fulfil our legal, regulatory, and contractual obligations under applicable laws`,
        `To enforce our Terms of Use, Community Guidelines, and other applicable policies`,
      ],
    },
    {
      n: "4",
      title: "Legal Basis for Processing Personal Information",
      body: [
        `CheckUpdate processes personal information only where we have a valid and lawful basis to do so. Our processing activities are grounded in the following legal bases, which may vary depending on the nature of the data and the purpose of processing:`,
      ],
      sub: [
        {
          n: "4.1",
          title: "Consent",
          body: [
            `Where you have freely, specifically, and unambiguously provided your consent to the collection or processing of your personal information — for example, by subscribing to our newsletter, accepting cookies, or submitting content — we process your data on the basis of that consent. You may withdraw your consent at any time without prejudice to the lawfulness of any prior processing.`,
          ],
        },
        {
          n: "4.2",
          title: "Legitimate Interests",
          body: [
            `We may process personal information where it is necessary for our legitimate business interests, provided that those interests are not overridden by your rights and freedoms. Our legitimate interests include the delivery and improvement of our media services, audience analytics, editorial research, fraud prevention, platform security, and the management of our business operations.`,
          ],
        },
        {
          n: "4.3",
          title: "Performance of a Contract or Service",
          body: [
            `Where you request a specific service from us — such as a newsletter subscription or user account registration — we process your personal information to the extent necessary to deliver that service or fulfil our obligations arising from it.`,
          ],
        },
        {
          n: "4.4",
          title: "Compliance with Legal Obligations",
          body: [
            `We may process personal information where we are required to do so by law, including in response to lawful orders from regulatory authorities, courts, or law enforcement agencies.`,
          ],
        },
      ],
      after: [
        `CheckUpdate is committed to compliance with the Nigeria Data Protection Act (NDPA) and its implementing regulations, including the Nigeria Data Protection Regulation (NDPR), as administered by the Nigeria Data Protection Commission (NDPC). Where our services extend to users in other jurisdictions, we also endeavour to align our data protection practices with applicable international privacy standards, including the General Data Protection Regulation (GDPR) for users within the European Economic Area.`,
      ],
    },
    {
      n: "5",
      title: "Cookies and Similar Tracking Technologies",
      body: [
        `CheckUpdate uses cookies and similar tracking technologies to enhance your browsing experience, support the functionality of our digital platforms, and enable us to understand how our content is accessed and consumed. Cookies are small text files stored on your device when you visit a website. They allow the website to recognise your device and remember certain information about your visit.`,
      ],
      sub: [
        {
          n: "5.1",
          title: "How We Use Cookies",
          body: [`We use cookies and similar technologies for the following purposes:`],
          list: [
            `Essential functionality: To ensure core features of our website operate correctly, including navigation, page security, and session management`,
            `User preferences: To remember your settings and choices — such as language preferences, content display options, and notification preferences — so you do not need to re-configure them on each visit`,
            `Traffic measurement and analytics: To collect anonymised and aggregated data about how visitors interact with our platforms, including page views, session duration, and navigation patterns, enabling us to improve our content and user experience`,
            `Performance and optimisation: To monitor platform speed, identify technical issues, and support ongoing improvements to our digital infrastructure`,
            `Content personalisation: To understand your interests and reading habits so that we may surface content most relevant to you`,
            `Advertising effectiveness: To measure the performance of advertising campaigns, support interest-based advertising, and ensure our marketing activities are relevant and proportionate`,
          ],
        },
        {
          n: "5.2",
          title: "Your Cookie Choices",
          body: [
            `You have the right to control the use of cookies. You may configure your browser settings to refuse, restrict, or delete cookies at any time. Please note that disabling certain categories of cookies, particularly essential cookies, may affect the functionality of our platforms and your ability to access certain features or services. Where required by law, we will seek your consent before placing non-essential cookies on your device.`,
            `A detailed list of the cookies we use, including their names, providers, purposes, and durations, is set out in the Cookie Information Table in Section 15 of this Privacy Policy.`,
          ],
        },
      ],
    },
    {
      n: "6",
      title: "Sharing and Disclosure of Personal Information",
      body: [
        `CheckUpdate does not sell your personal information to third parties. We treat your personal data with care and share it only in the circumstances described below.`,
      ],
      sub: [
        {
          n: "6.1",
          title: "Trusted Service Providers",
          body: [
            `We may share personal information with trusted third-party service providers who assist us in operating our platforms and delivering our services. These providers are contractually bound to use your personal information solely for the purposes of providing services to CheckUpdate and must handle it in accordance with applicable data protection standards. These service providers may include:`,
          ],
          list: [
            `Website hosting, cloud infrastructure, and content delivery network (CDN) providers`,
            `Web analytics and audience measurement platforms`,
            `Advertising technology platforms and marketing partners`,
            `Email delivery, newsletter management, and communication services`,
            `Customer support and helpdesk software providers`,
            `Payment processing providers, where applicable`,
            `Cybersecurity and fraud prevention services`,
          ],
        },
        {
          n: "6.2",
          title: "Legal and Regulatory Disclosures",
          body: [`We may disclose personal information where required or permitted by law, including:`],
          list: [
            `In response to a valid court order, subpoena, legal process, or formal request from a regulatory authority or law enforcement agency`,
            `Where we are required to report or disclose information under applicable legislation, including anti-money laundering, anti-fraud, or national security laws`,
            `Where necessary to establish, exercise, or defend legal claims involving CheckUpdate`,
          ],
        },
        {
          n: "6.3",
          title: "Protection of Rights and Security",
          body: [
            `We may disclose personal information where we reasonably believe it is necessary to protect the rights, property, or safety of CheckUpdate, our employees, our users, or the general public — including to prevent illegal activity, enforce our Terms of Use, or address security threats.`,
          ],
        },
        {
          n: "6.4",
          title: "Corporate Transactions",
          body: [
            `In the event of a merger, acquisition, joint venture, restructuring, financing transaction, or sale of all or a portion of CheckUpdate's assets or business, personal information held by CheckUpdate may be transferred to the acquiring entity or relevant transaction parties, subject to applicable law and appropriate confidentiality obligations. We will notify users of any such transfer where required by law.`,
          ],
        },
      ],
    },
    {
      n: "7",
      title: "International Data Transfers",
      body: [
        `CheckUpdate operates as a digital platform with a global audience, and as such, personal information we collect may be transferred to, stored in, or processed in countries outside Nigeria or outside your country of residence. This may occur, for example, when we use cloud-based infrastructure, analytics tools, or communication platforms hosted in other jurisdictions.`,
        `Where personal information is transferred internationally, CheckUpdate will take reasonable steps to ensure that appropriate safeguards are in place to protect your personal information in accordance with applicable data protection laws. Such safeguards may include contractual arrangements with service providers, adherence to applicable data transfer mechanisms, and technical security controls designed to maintain the confidentiality and integrity of your data throughout the transfer process.`,
        `By using our platforms, you acknowledge that your personal information may be processed in jurisdictions that may have different data protection standards from those applicable in your country. We remain committed to ensuring that any such transfers are conducted responsibly and in compliance with applicable legal requirements.`,
      ],
    },
    {
      n: "8",
      title: "Data Retention",
      body: [
        `CheckUpdate retains personal information only for as long as is necessary to fulfil the purposes for which it was collected, or as required by applicable laws, regulatory obligations, contractual arrangements, or legitimate business needs.`,
        `The specific period for which we retain personal information will depend on factors including the nature of the data, the purpose for which it was collected, and any applicable legal retention requirements. By way of general principle:`,
      ],
      list: [
        `Personal information collected in connection with newsletter subscriptions will be retained for as long as your subscription remains active, and for a reasonable period thereafter in order to process unsubscribe requests or address related queries`,
        `User-generated content, including comments, will be retained in accordance with our content moderation policies, subject to your right to request deletion`,
        `Technical and analytics data will be retained for the period required to support platform analysis, security monitoring, and performance improvement activities`,
        `Information retained for legal, compliance, or dispute resolution purposes will be held for the period prescribed by applicable law or for the duration of any relevant proceedings`,
      ],
      after: [
        `When personal information is no longer required, CheckUpdate will take reasonable steps to securely delete, anonymise, or archive it in a manner that prevents unauthorised access or re-identification.`,
      ],
    },
    {
      n: "9",
      title: "Your Privacy Rights",
      body: [
        `CheckUpdate respects your rights in relation to your personal information. Depending on your location and the applicable data protection laws, you may have the following rights:`,
      ],
      list: [
        `Right of Access: You have the right to request a copy of the personal information we hold about you, along with information about how it is used and with whom it has been shared`,
        `Right to Rectification: You have the right to request that we correct any inaccurate or incomplete personal information we hold about you`,
        `Right to Erasure: You have the right to request the deletion of your personal information where it is no longer necessary for the purposes for which it was collected, where you have withdrawn consent, or where processing is otherwise unlawful`,
        `Right to Withdraw Consent: Where our processing of your personal information is based on your consent, you may withdraw that consent at any time. Withdrawal of consent does not affect the lawfulness of processing carried out before the withdrawal`,
        `Right to Restriction of Processing: You may have the right to request that we restrict the processing of your personal information in certain circumstances, such as where you contest the accuracy of the data or where processing is unlawful but you do not wish the data to be erased`,
        `Right to Object: You may have the right to object to the processing of your personal information where that processing is based on our legitimate interests, including for the purpose of direct marketing`,
        `Right to Data Portability: Where applicable under relevant law, you may have the right to receive a structured, commonly used, and machine-readable copy of the personal information you have provided to us, and to request its transfer to another organisation`,
      ],
      after: [
        `To exercise any of the rights listed above, or to raise a concern regarding the processing of your personal information, please contact us using the contact details set out in Section 14 of this Privacy Policy. We will respond to your request within the timeframes prescribed by applicable law. We may need to verify your identity before processing your request.`,
        `If you are not satisfied with our response or believe that we are not processing your personal information in accordance with applicable law, you have the right to lodge a complaint with the Nigeria Data Protection Commission (NDPC) or any other competent supervisory authority in your jurisdiction.`,
      ],
    },
    {
      n: "10",
      title: "Data Security",
      body: [
        `CheckUpdate is committed to protecting the security of your personal information. We implement a range of administrative, technical, and organisational security measures designed to safeguard your data against unauthorised access, disclosure, alteration, loss, and destruction.`,
        `Our security measures include, but are not limited to:`,
      ],
      list: [
        `Secure digital infrastructure, including firewalls, intrusion detection systems, and regularly updated software environments`,
        `Access controls and authentication protocols to restrict access to personal information to authorised personnel only, on a need-to-know basis`,
        `Encryption of personal information in transit and at rest, where technically appropriate and feasible`,
        `Internal privacy and data protection policies, procedures, and training for employees and contractors who handle personal information`,
        `Periodic security assessments, audits, and vulnerability testing to identify and address potential risks`,
        `Incident response procedures to enable us to identify, respond to, and notify relevant parties of any data security incidents in a timely and compliant manner`,
      ],
      after: [
        `Notwithstanding the measures described above, no method of data transmission over the internet, and no method of electronic storage, can be guaranteed to be completely secure. While we strive to protect your personal information using commercially reasonable means, we cannot warrant or guarantee the absolute security of any information you transmit to us or that we store on your behalf. In the event of a security breach affecting your personal information, we will notify you and the relevant authorities in accordance with our legal obligations.`,
      ],
    },
    {
      n: "11",
      title: "Children's Privacy",
      body: [
        `CheckUpdate's digital platforms and services are intended for use by individuals who are at least 18 years of age, or the minimum age of digital consent applicable in their jurisdiction, whichever is higher. We do not knowingly collect, process, or retain personal information from children below the applicable age threshold.`,
        `If we become aware that we have inadvertently collected personal information from a child below the applicable age without the verifiable consent of a parent or legal guardian, we will take prompt steps to delete such information from our systems.`,
        `Parents and legal guardians who believe that their child may have provided personal information to CheckUpdate without appropriate consent are encouraged to contact us immediately using the contact details in Section 14 of this Privacy Policy. We will work with you to review and, where appropriate, delete the relevant information as quickly as possible.`,
      ],
    },
    {
      n: "12",
      title: "Third-Party Websites, Social Media, and External Links",
      body: [
        `CheckUpdate's platforms may contain hyperlinks to third-party websites, social media platforms, external applications, advertisement landing pages, and other services that are not operated or controlled by CheckUpdate. These links are provided for your convenience and information only.`,
        `CheckUpdate does not endorse, operate, or assume responsibility for the content, privacy practices, data collection activities, or security standards of any third-party services accessible through links on our platforms. Once you navigate away from a CheckUpdate platform to a third-party site or service, this Privacy Policy no longer applies to your interactions with that third party.`,
        `We strongly encourage you to review the privacy policies and terms of use of any third-party website or application you visit or interact with. Your use of third-party platforms is governed solely by those platforms' own policies and terms.`,
        `In particular, CheckUpdate maintains official pages and channels on various social media platforms. While we use these channels to engage with our community and share content, the social media platforms themselves operate independently under their own privacy frameworks, and any personal information you share through those platforms is subject to their respective privacy policies.`,
      ],
    },
    {
      n: "13",
      title: "Changes to This Privacy Policy",
      body: [
        `CheckUpdate reserves the right to update, amend, or revise this Privacy Policy from time to time in response to changes in applicable law, evolving data protection standards, new technologies, changes in our business operations, or improvements in our privacy practices.`,
        `When we make material changes to this Privacy Policy, we will publish the revised version on our website with an updated "Last Updated" date prominently displayed at the top of the document. Where required by applicable law or where changes are significant, we may provide additional notice to users through our platform, via email, or through other appropriate communication channels.`,
        `We encourage you to review this Privacy Policy periodically to stay informed about how CheckUpdate collects, uses, and protects your personal information. Your continued use of our platforms following the publication of any revised Privacy Policy constitutes your acknowledgement of the updated terms, subject to applicable legal requirements regarding consent.`,
      ],
    },
  ];

  const h2Style = {
    fontSize: "1.4rem",
    fontWeight: 800,
    color: text,
    margin: "0 0 1rem 0",
    display: "flex",
    alignItems: "baseline",
    gap: "0.6rem",
  };

  const h3Style = {
    fontSize: "1.05rem",
    fontWeight: 700,
    color: "#dc2626",
    margin: "1.5rem 0 0.75rem 0",
  };

  const pStyle = {
    color: subtext,
    lineHeight: 1.75,
    fontSize: "1rem",
    margin: "0 0 1rem 0",
  };

  const numBadge = (n) => (
    <span
      style={{
        background: "#ba0014",
        color: "#fff",
        fontSize: "0.85rem",
        fontWeight: 800,
        padding: "0.15rem 0.55rem",
        borderRadius: "6px",
      }}
    >
      {n}
    </span>
  );

  const renderList = (items) => (
    <ul style={{ margin: "0 0 1rem 0", paddingLeft: "1.4rem" }}>
      {items.map((item, i) => (
        <li key={i} style={{ color: subtext, lineHeight: 1.7, marginBottom: "0.6rem", paddingLeft: "0.3rem" }}>
          {item}
        </li>
      ))}
    </ul>
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        background: bg,
        color: text,
        fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif",
        transition: "background 0.3s ease, color 0.3s ease",
      }}
    >
      {/* Top bar */}
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          background: dark ? "rgba(10,5,5,0.85)" : "rgba(255,255,255,0.9)",
          backdropFilter: "blur(8px)",
          borderBottom: `1px solid ${border}`,
        }}
      >
        <div
          style={{
            maxWidth: "860px",
            margin: "0 auto",
            padding: "1rem 1.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Link to="/" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
            <img src={Logo} alt="CheckUpdate" style={{ height: "28px", width: "auto" }} />
          </Link>
          <button
            onClick={() => setDark(!dark)}
            style={{
              border: `1px solid #dc2626`,
              background: "transparent",
              color: "#dc2626",
              padding: "0.4rem 0.9rem",
              borderRadius: "999px",
              fontSize: "0.8rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {dark ? "Light Mode" : "Dark Mode"}
          </button>
        </div>
      </div>

      <div style={{ maxWidth: "860px", margin: "0 auto", padding: "3rem 1.5rem 5rem" }}>
        {/* Header */}
        <div style={{ marginBottom: "3rem" }}>
          <span
            style={{
              display: "inline-block",
              background: "#ba0014",
              color: "#ffffff",
              fontSize: "0.7rem",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              padding: "0.3rem 0.75rem",
              borderRadius: "4px",
              marginBottom: "1rem",
            }}
          >
            CheckUpdate
          </span>
          <h1
            style={{
              fontSize: "2.4rem",
              fontWeight: 900,
              margin: "0 0 0.5rem 0",
              letterSpacing: "-0.02em",
              color: text,
            }}
          >
            Privacy Policy
          </h1>
          <p style={{ fontStyle: "italic", color: subtext, margin: 0 }}>Last Updated: June 2025</p>
        </div>

        {sections.map((s) => (
          <section key={s.n} style={{ marginBottom: "2.5rem" }}>
            <h2 style={h2Style}>
              {numBadge(s.n)} {s.title}
            </h2>

            {s.body && s.body.map((p, i) => <p key={i} style={pStyle}>{p}</p>)}
            {s.list && renderList(s.list)}
            {s.after && s.after.map((p, i) => <p key={`after-${i}`} style={pStyle}>{p}</p>)}

            {s.sub &&
              s.sub.map((sub) => (
                <div key={sub.n}>
                  <h3 style={h3Style}>
                    {sub.n} {sub.title}
                  </h3>
                  {sub.body && sub.body.map((p, i) => <p key={i} style={pStyle}>{p}</p>)}
                  {sub.list && renderList(sub.list)}
                  {sub.after && sub.after.map((p, i) => <p key={`sa-${i}`} style={pStyle}>{p}</p>)}
                </div>
              ))}
          </section>
        ))}

        {/* Section 14 — Contact */}
        <section
          style={{
            marginBottom: "2.5rem",
            background: bgAlt,
            border: `1px solid ${border}`,
            borderRadius: "12px",
            padding: "1.75rem",
          }}
        >
          <h2 style={h2Style}>{numBadge("14")} Contact Information</h2>
          <p style={pStyle}>
            If you have any questions, concerns, or requests relating to this Privacy Policy or the processing of your personal information by CheckUpdate, or if you wish to exercise any of your privacy rights as described in Section 9, please do not hesitate to contact us using the details provided below.
          </p>
          <p style={{ ...pStyle, fontWeight: 700, color: text }}>
            Company Name: CheckUpdate Digital Media Limited
          </p>
          <ul style={{ listStyle: "none", padding: 0, margin: "0 0 1rem 0", color: subtext, lineHeight: 1.9 }}>
            <li>Registered Business Address: [Registered Business Address — Placeholder]</li>
            <li>Official Privacy / Data Protection Contact Email: [privacy@checkupdate.com — Placeholder]</li>
            <li>Data Protection Officer (DPO): [Name of DPO or Privacy Officer — Placeholder]</li>
            <li>DPO Email Address: [DPO Email Address — Placeholder]</li>
            <li>Customer Support Contact: [support@checkupdate.com — Placeholder]</li>
          </ul>
          <p style={pStyle}>
            We will endeavour to respond to all privacy-related enquiries and requests within the timeframes prescribed by applicable law. Where a request is complex or involves multiple data subjects, we will notify you of any required extension to the standard response period.
          </p>
        </section>

        {/* Section 15 — Cookie Table */}
        <section style={{ marginBottom: "2.5rem" }}>
          <h2 style={h2Style}>{numBadge("15")} Cookie Information Table</h2>
          <p style={pStyle}>
            The table below provides details of the primary cookies and similar tracking technologies used across CheckUpdate's digital platforms, including their provider, name, purpose, category, and storage duration. This list is representative and may be updated periodically. Please check this section regularly for the most current information.
          </p>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "0.5rem", minWidth: "640px" }}>
              <thead>
                <tr>
                  {["Cookie Provider", "Cookie Name", "Purpose", "Category", "Duration"].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        textAlign: "left",
                        padding: "0.75rem 0.9rem",
                        background: "#ba0014",
                        color: "#ffffff",
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        borderRadius:
                          i === 0 ? "8px 0 0 0" : i === 4 ? "0 8px 0 0" : "0",
                        whiteSpace: i === 0 || i === 1 || i === 3 || i === 4 ? "nowrap" : "normal",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cookieTable.map((row, i) => (
                  <tr key={row.provider + i} style={{ background: i % 2 === 0 ? bgAlt : "transparent" }}>
                    <td style={{ padding: "0.75rem 0.9rem", fontWeight: 700, color: "#dc2626", verticalAlign: "top", borderBottom: `1px solid ${border}`, fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                      {row.provider}
                    </td>
                    <td style={{ padding: "0.75rem 0.9rem", color: text, verticalAlign: "top", borderBottom: `1px solid ${border}`, fontSize: "0.85rem", fontFamily: "monospace", whiteSpace: "nowrap" }}>
                      {row.name}
                    </td>
                    <td style={{ padding: "0.75rem 0.9rem", color: subtext, verticalAlign: "top", borderBottom: `1px solid ${border}`, fontSize: "0.85rem", lineHeight: 1.55, minWidth: "240px" }}>
                      {row.purpose}
                    </td>
                    <td style={{ padding: "0.75rem 0.9rem", color: subtext, verticalAlign: "top", borderBottom: `1px solid ${border}`, fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                      {row.category}
                    </td>
                    <td style={{ padding: "0.75rem 0.9rem", color: subtext, verticalAlign: "top", borderBottom: `1px solid ${border}`, fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                      {row.duration}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ ...pStyle, fontSize: "0.88rem", marginTop: "1rem" }}>
            Note: The duration of certain cookies may vary depending on your browser configuration, privacy settings, and whether you interact with specific features or third-party services on our platforms. Essential cookies cannot be disabled without affecting core platform functionality. For all other cookie categories, you may manage your preferences through your browser settings or any cookie consent mechanism available on our website.
          </p>
        </section>

        <p style={{ textAlign: "center", fontStyle: "italic", color: subtext, fontSize: "0.85rem", marginTop: "3rem" }}>
          © 2025 CheckUpdate Digital Media Limited. All rights reserved.
          <br />
          This Privacy Policy was last reviewed and updated in June 2025.
        </p>
      </div>
    </div>
  );
}