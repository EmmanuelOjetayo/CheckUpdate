import React, { useState } from "react";
import Footer from "../footer";
import { Sun, Moon } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "../../assets/loading-logo.png";

const fontFamily = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

// CheckUpdate — Terms and Conditions of Use
// Colors:
// Primary Accent Red:  #ba0014
// Secondary/Alert Red: #dc2626
// Dark Mode Background: #0a0505 / #0f1113
// Light Mode Background: #ffffff

export default function TermsAndConditions() {
  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem('theme');
    if (stored) return stored === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  React.useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  const bg = dark ? "#0a0505" : "#ffffff";
  const bgAlt = dark ? "#0f1113" : "#f8f8f8";
  const text = dark ? "#f5f1f1" : "#1a1a1a";
  const subtext = dark ? "#c9bcbc" : "#4b4b4b";
  const border = dark ? "rgba(220,38,38,0.25)" : "rgba(186,0,20,0.15)";

  const sections = [
    {
      n: "1",
      title: "Introduction",
      body: [
        `Welcome to CheckUpdate. These Terms and Conditions of Use ("Terms") govern your access to and use of CheckUpdate's website, newsletters, mobile platforms, social media channels, and any other digital products or services operated by CheckUpdate Digital Media Limited ("CheckUpdate", "we", "us", or "our").`,
        `By accessing or using any CheckUpdate platform or service, you confirm that you have read, understood, and agree to be bound by these Terms. If you do not agree with any part of these Terms, you must immediately discontinue use of our platforms.`,
        `CheckUpdate reserves the right to amend these Terms at any time. Continued use of our services following the publication of any revised Terms constitutes your acceptance of the updated version. Material changes will be communicated in accordance with Section 19 of these Terms.`,
      ],
    },
    {
      n: "2",
      title: "Definitions",
      body: [`For the purposes of these Terms, the following definitions apply:`],
      list: [
        `"Platform" refers to CheckUpdate's website, mobile applications, newsletters, RSS feeds, social media pages, and any other digital channel operated by CheckUpdate.`,
        `"Content" refers to all text, images, videos, audio, graphics, data, news articles, opinion pieces, and any other material published on or made available through the Platform.`,
        `"User" or "you" refers to any individual or entity that accesses, browses, or uses the Platform in any manner.`,
        `"Account" refers to any registered user profile created on the Platform where such functionality is available.`,
        `"User-Generated Content" refers to any comments, submissions, messages, feedback, letters, or other content contributed by Users to the Platform.`,
      ],
    },
    {
      n: "3",
      title: "Eligibility and Access",
      body: [
        `CheckUpdate's platforms are intended for use by individuals who are at least 18 years of age, or the minimum age of digital consent applicable in their jurisdiction, whichever is higher. By accessing the Platform, you represent and warrant that you meet these eligibility requirements.`,
        `We reserve the right to restrict access to the Platform or to specific features and content, at our discretion, without notice, and for any reason permitted under applicable law. This includes access restrictions based on geographic location, regulatory requirements, or technical limitations.`,
      ],
    },
    {
      n: "4",
      title: "Use of the Platform",
      sub: [
        {
          n: "4.1",
          title: "Permitted Use",
          body: [`You may access and use the Platform for personal, non-commercial purposes, subject to these Terms. You are permitted to:`],
          list: [
            `Read, view, and engage with published Content for personal information and entertainment purposes.`,
            `Share links to CheckUpdate Content through social media, email, or other personal communication channels, provided such sharing includes appropriate attribution to CheckUpdate.`,
            `Subscribe to newsletters and opt into notification services offered by CheckUpdate, in accordance with our Privacy Policy.`,
            `Participate in interactive features, polls, surveys, competitions, or community features where available, subject to any additional rules governing such features.`,
          ],
        },
        {
          n: "4.2",
          title: "Prohibited Use",
          body: [`You must not use the Platform in any manner that:`],
          list: [
            `Violates any applicable local, national, or international law or regulation.`,
            `Involves the unauthorised reproduction, redistribution, sale, licensing, publication, or commercial exploitation of any CheckUpdate Content without prior written authorisation.`,
            `Involves the use of automated tools, bots, scrapers, crawlers, or other technologies to extract, index, aggregate, or republish Content in bulk without CheckUpdate's express written consent.`,
            `Constitutes harassment, abuse, threats, defamation, or any form of harmful conduct directed at CheckUpdate, its employees, contributors, or other users.`,
            `Involves the submission or distribution of false, misleading, defamatory, obscene, offensive, or unlawful material through any feature or channel on the Platform.`,
            `Seeks to interfere with, disrupt, or compromise the security, functionality, or integrity of the Platform or its underlying infrastructure.`,
            `Involves impersonation of CheckUpdate, its editorial staff, contributors, or any third party.`,
            `Involves the collection or harvesting of personal information about other users without their explicit consent.`,
          ],
        },
      ],
    },
    {
      n: "5",
      title: "Intellectual Property",
      sub: [
        {
          n: "5.1",
          title: "CheckUpdate's Intellectual Property",
          body: [
            `All Content published on the Platform — including but not limited to articles, investigative reports, opinion pieces, photographs, videos, graphics, data visualisations, headlines, metadata, and the overall selection and arrangement of Content — is the intellectual property of CheckUpdate Digital Media Limited or its licensed contributors, unless otherwise indicated.`,
            `All trademarks, service marks, logos, and trade names displayed on the Platform are the exclusive property of CheckUpdate or their respective third-party owners. No licence or right to use any such marks is granted by these Terms or by your use of the Platform.`,
          ],
        },
        {
          n: "5.2",
          title: "Restrictions on Use",
          body: [
            `You may not reproduce, modify, adapt, translate, distribute, republish, broadcast, display, perform, or otherwise exploit any CheckUpdate Content for commercial purposes without obtaining prior written permission from CheckUpdate. Requests for syndication, republication, or content licensing should be directed to our editorial team at the contact details provided in Section 20 of these Terms.`,
            `Fair dealing and fair use principles may apply for the purposes of personal research, private study, criticism, review, or news reporting, in accordance with applicable copyright law.`,
          ],
        },
      ],
    },
    {
      n: "6",
      title: "User-Generated Content",
      sub: [
        {
          n: "6.1",
          title: "Your Submissions",
          body: [
            `Where the Platform includes features that allow Users to submit content — such as comments, letters to the editor, reader contributions, forum posts, or survey responses — you are responsible for ensuring that any content you submit:`,
          ],
          list: [
            `Is accurate, truthful, and not misleading.`,
            `Does not infringe the intellectual property, privacy, or other rights of any third party.`,
            `Does not contain material that is unlawful, defamatory, threatening, abusive, obscene, or otherwise objectionable.`,
            `Complies with CheckUpdate's Community Guidelines and any other applicable rules published on the Platform.`,
          ],
        },
        {
          n: "6.2",
          title: "Licence Granted to CheckUpdate",
          body: [
            `By submitting any User-Generated Content to the Platform, you grant CheckUpdate a non-exclusive, royalty-free, worldwide, perpetual licence to use, reproduce, publish, modify, adapt, translate, distribute, display, and create derivative works from such content in connection with our editorial, marketing, and platform operations. You represent and warrant that you have the rights necessary to grant this licence.`,
          ],
        },
        {
          n: "6.3",
          title: "Moderation and Removal",
          body: [
            `CheckUpdate reserves the right, but not the obligation, to review, moderate, edit, refuse to publish, or remove any User-Generated Content at any time and without prior notice, including where such content violates these Terms, our Community Guidelines, or applicable law. CheckUpdate is not liable for any User-Generated Content published on the Platform, nor for any loss or damage arising from your reliance on such content.`,
          ],
        },
      ],
    },
    {
      n: "7",
      title: "Privacy and Data Protection",
      body: [
        `CheckUpdate's collection, use, and protection of your personal information is governed by our Privacy Policy, which is incorporated by reference into these Terms. By using the Platform, you acknowledge and agree to the processing of your personal information in accordance with our Privacy Policy.`,
        `Our Privacy Policy is available at all times on the Platform and can also be requested from our data protection contact using the details in Section 20 of these Terms.`,
      ],
    },
    {
      n: "8",
      title: "Disclaimers",
      sub: [
        {
          n: "8.1",
          title: "Accuracy of Content",
          body: [
            `CheckUpdate endeavours to publish accurate, timely, and well-sourced content. However, we make no warranties, representations, or guarantees — express or implied — regarding the completeness, accuracy, reliability, or suitability of any Content published on the Platform. Content is provided for general information and entertainment purposes only and should not be relied upon as professional advice of any nature, including legal, financial, medical, or investment advice.`,
          ],
        },
        {
          n: "8.2",
          title: "Platform Availability",
          body: [
            `CheckUpdate does not guarantee uninterrupted or error-free access to the Platform. We reserve the right to modify, suspend, or discontinue the Platform, or any feature or service within it, at any time without notice. CheckUpdate shall not be liable for any loss or inconvenience caused by any unavailability of the Platform, whether due to scheduled maintenance, technical issues, or circumstances beyond our reasonable control.`,
          ],
        },
        {
          n: "8.3",
          title: "Third-Party Content and Links",
          body: [
            `The Platform may contain links to third-party websites, advertiser content, sponsored material, or externally sourced information. CheckUpdate does not endorse, control, or assume any responsibility for the accuracy, reliability, or legality of content available on any third-party platform. Your access to and use of third-party resources is entirely at your own risk.`,
          ],
        },
      ],
    },
    {
      n: "9",
      title: "Limitation of Liability",
      body: [
        `To the fullest extent permitted by applicable law, CheckUpdate Digital Media Limited, its directors, officers, employees, contributors, agents, and affiliates shall not be liable for any direct, indirect, incidental, consequential, special, punitive, or exemplary damages arising from or in connection with:`,
      ],
      list: [
        `Your use of, or inability to use, the Platform or any Content thereon.`,
        `Any error, inaccuracy, or omission in published Content.`,
        `Unauthorised access to or alteration of your data.`,
        `Any decision made or action taken in reliance on Content published on the Platform.`,
        `Loss of data, revenue, goodwill, or other intangible losses.`,
      ],
      after: [
        `This limitation applies regardless of whether the claim is based in contract, tort, negligence, strict liability, or any other legal theory, and even if CheckUpdate has been advised of the possibility of such damages.`,
      ],
    },
    {
      n: "10",
      title: "Indemnification",
      body: [
        `You agree to indemnify, defend, and hold harmless CheckUpdate Digital Media Limited and its directors, officers, employees, contributors, and agents from and against any claims, liabilities, damages, losses, costs, and expenses (including reasonable legal fees) arising from or in connection with:`,
      ],
      list: [
        `Your breach of these Terms or violation of applicable law.`,
        `Your use of the Platform or any Content thereon.`,
        `Any User-Generated Content submitted by you to the Platform.`,
        `Any infringement by you of the intellectual property or other rights of any third party.`,
      ],
    },
    {
      n: "11",
      title: "Accounts and Registration",
      body: [
        `Where CheckUpdate offers account registration functionality, you are responsible for maintaining the confidentiality of your login credentials and for all activities that occur under your account. You must notify CheckUpdate immediately upon becoming aware of any unauthorised use of your account or any security breach.`,
        `CheckUpdate reserves the right to suspend, disable, or terminate your account at any time and without prior notice where we reasonably believe that you have violated these Terms, engaged in fraudulent activity, or posed a risk to the integrity of the Platform or other users.`,
      ],
    },
    {
      n: "12",
      title: "Advertising and Sponsored Content",
      body: [
        `CheckUpdate may display advertising, sponsored content, native advertising, and promotional material on the Platform. CheckUpdate does not endorse any advertiser's products, services, or claims. Advertising and sponsored content will be clearly identified in accordance with applicable advertising standards and applicable law.`,
        `CheckUpdate's advertising activities are conducted independently of our editorial function. Advertisers do not have editorial influence over CheckUpdate's news content, investigative reporting, or editorial positions, which are governed separately by our Editorial Policy.`,
      ],
    },
    {
      n: "13",
      title: "Subscription and Premium Services",
      body: [
        `Where CheckUpdate offers premium subscription services, paid newsletters, or other paid content tiers, the purchase and access terms applicable to those services will be set out in separate subscription terms provided at the point of purchase. In the event of any conflict between those subscription terms and these General Terms and Conditions, the subscription-specific terms shall prevail in respect of the relevant service.`,
      ],
    },
    {
      n: "14",
      title: "Competitions and Promotions",
      body: [
        `Any competitions, prize draws, giveaways, or promotions hosted on the Platform will be governed by separate terms and conditions published at the time of each promotion. By participating in any such promotion, you agree to be bound by the applicable promotional terms and conditions, in addition to these General Terms.`,
      ],
    },
    {
      n: "15",
      title: "Governing Law and Jurisdiction",
      body: [
        `These Terms and Conditions shall be governed by and construed in accordance with the laws of the Federal Republic of Nigeria. Any dispute arising from or in connection with these Terms shall be subject to the exclusive jurisdiction of the courts of Nigeria, without prejudice to your statutory rights under applicable consumer protection legislation in your jurisdiction.`,
        `Where you are located outside Nigeria and are covered by additional consumer protection or data protection laws in your jurisdiction, those protections are not waived by these Terms.`,
      ],
    },
    {
      n: "16",
      title: "Dispute Resolution",
      body: [
        `If you have a complaint or dispute relating to your use of the Platform or CheckUpdate's services, we encourage you to contact us in the first instance using the details in Section 20 of these Terms. CheckUpdate will endeavour to resolve complaints promptly and fairly.`,
        `Where a dispute cannot be resolved informally, the parties may explore alternative dispute resolution mechanisms, including mediation, before pursuing formal legal proceedings, in accordance with applicable law.`,
      ],
    },
    {
      n: "17",
      title: "Severability",
      body: [
        `If any provision of these Terms is found to be invalid, unlawful, or unenforceable by a court or competent authority, such provision shall be severed from the remaining Terms, which shall continue in full force and effect to the maximum extent permitted by law.`,
      ],
    },
    {
      n: "18",
      title: "Entire Agreement",
      body: [
        `These Terms, together with CheckUpdate's Privacy Policy, Editorial Policy, Cookie Policy, and any other policies or guidelines published on the Platform, constitute the entire agreement between you and CheckUpdate in relation to your use of the Platform and supersede all prior representations, communications, or agreements on the same subject matter.`,
      ],
    },
    {
      n: "19",
      title: "Changes to These Terms",
      body: [
        `CheckUpdate reserves the right to update, amend, or revise these Terms at any time. When we make material changes, we will publish the revised version on the Platform with an updated "Last Updated" date. Where required by law or where changes are significant, we may provide additional notice through the Platform, by email, or through other appropriate communication channels.`,
        `Your continued use of the Platform following publication of any revised Terms constitutes your acceptance of the updated Terms, subject to applicable legal requirements.`,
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
    <>
    <div
      style={{
        minHeight: "100vh",
        background: bg,
        color: text,
        fontFamily: fontFamily,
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
          <Link to="/">
            <img src={Logo} alt="CheckUpdate" style={{ height: "24px", width: "auto" }} />
          </Link>
          <button
            onClick={() => setDark(!dark)}
            className="p-2 text-red-600 hover:scale-110 transition-transform"
          >
            {dark ? <Sun size={22} /> : <Moon size={22} />}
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
            Terms and Conditions of Use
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
                  {sub.body.map((p, i) => (
                    <p key={i} style={pStyle}>{p}</p>
                  ))}
                  {sub.list && renderList(sub.list)}
                  {sub.after && sub.after.map((p, i) => <p key={`sa-${i}`} style={pStyle}>{p}</p>)}
                </div>
              ))}
          </section>
        ))}

        {/* Contact */}
        <section
          style={{
            marginBottom: "2rem",
            background: bgAlt,
            border: `1px solid ${border}`,
            borderRadius: "12px",
            padding: "1.75rem",
          }}
        >
          <h2 style={h2Style}>{numBadge("20")} Contact Information</h2>
          <p style={pStyle}>
            If you have any questions, concerns, or requests relating to these Terms and Conditions, please contact us at:
          </p>
          <p style={{ ...pStyle, fontWeight: 700, color: text }}>
            Company Name: CheckUpdate Digital Media Limited
          </p>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, color: subtext, lineHeight: 1.9 }}>
            <li>Registered Business Address: [Registered Business Address — Placeholder]</li>
            <li>General Enquiries Email: [hello@checkupdate.com — Placeholder]</li>
            <li>Legal / Compliance Contact Email: [legal@checkupdate.com — Placeholder]</li>
            <li>Customer Support: [support@checkupdate.com — Placeholder]</li>
          </ul>
        </section>

        <p style={{ textAlign: "center", fontStyle: "italic", color: subtext, fontSize: "0.85rem", marginTop: "3rem" }}>
          © 2025 CheckUpdate Digital Media Limited. All rights reserved.
          <br />
          These Terms and Conditions were last reviewed and updated in June 2025.
        </p>
      </div>
    </div>
      <Footer />
    </>
  );
}