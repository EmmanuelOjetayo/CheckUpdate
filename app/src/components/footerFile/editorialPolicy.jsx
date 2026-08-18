import React, { useState, useEffect } from "react";
import { Sun, Moon } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "../../assets/loading-logo.png";

// CheckUpdate — Editorial Policy
// Colors:
// Primary Accent Red:  #ba0014
// Secondary/Alert Red: #dc2626
// Dark Mode Background: #0a0505 / #0f1113
// Light Mode Background: #ffffff

const fontFamily = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

export default function EditorialPolicy() {
  const [dark, setDark] = useState(() => {
    const storedTheme = localStorage.getItem("theme");
    if (storedTheme) return storedTheme === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  const bg = dark ? "#0a0505" : "#ffffff";
  const bgAlt = dark ? "#0f1113" : "#f8f8f8";
  const text = dark ? "#f5f1f1" : "#1a1a1a";
  const subtext = dark ? "#c9bcbc" : "#4b4b4b";
  const border = dark ? "rgba(220,38,38,0.25)" : "rgba(186,0,20,0.15)";

  const principles = [
    { name: "Accuracy", commitment: "We verify claims before publication. Corrections are made promptly and transparently." },
    { name: "Independence", commitment: "Editorial decisions are made free from commercial, political, or advertiser influence." },
    { name: "Fairness", commitment: "All parties featured in a story are given reasonable opportunity to respond." },
    { name: "Transparency", commitment: "We disclose conflicts of interest, funding sources, and material affiliations." },
    { name: "Accountability", commitment: "We own our errors, correct the record clearly, and respond to reader concerns." },
    { name: "Minimising Harm", commitment: "We weigh public interest against the potential harm that publication may cause." },
  ];

  const sections = [
    {
      n: "1",
      title: "Purpose and Scope",
      body: [
        `This Editorial Policy sets out the standards, principles, and practices that guide all content produced, commissioned, published, and distributed by CheckUpdate Digital Media Limited ("CheckUpdate"). It applies to all members of CheckUpdate's editorial team, including staff journalists, editors, freelance contributors, columnists, and any individual who creates content on behalf of CheckUpdate.`,
        `This Policy governs all editorial output across CheckUpdate's platforms, including but not limited to news articles, investigative reports, opinion and analysis pieces, features, interviews, multimedia content, newsletters, social media publications, and any other content published under the CheckUpdate brand.`,
        `CheckUpdate is committed to journalism that informs, empowers, and connects audiences — and to maintaining the public trust that is essential to that mission. This Policy exists to codify our obligations to our readers, our sources, and the broader public interest.`,
      ],
    },
    {
      n: "2",
      title: "Core Editorial Principles",
      body: [
        `CheckUpdate's editorial work is grounded in six foundational principles. These principles are not aspirational — they are operational commitments that govern every editorial decision we make.`,
      ],
      table: true,
    },
    {
      n: "3",
      title: "Editorial Independence",
      body: [
        `CheckUpdate operates with full editorial independence from commercial interests, advertisers, investors, political organisations, and all external parties. Editorial decisions — including decisions about what stories to cover, how to frame them, what sources to include, and what editorial positions to take — are made solely on journalistic merit and in the public interest.`,
        `No advertiser, sponsor, business partner, or third party may influence, direct, or interfere with CheckUpdate's editorial content. Any attempt to do so will be disclosed to editorial leadership and, where appropriate, to our readers.`,
        `The newsroom operates independently of CheckUpdate's commercial and business development functions. Revenue relationships do not determine editorial coverage. Our commercial team may not instruct or pressure editorial staff, and editorial staff must not seek commercial advantage from their reporting.`,
      ],
    },
    {
      n: "4",
      title: "Accuracy and Verification",
      sub: [
        {
          n: "4.1",
          title: "Pre-Publication Verification",
          body: [
            `CheckUpdate's journalists and editors are required to verify all factual claims before publication. Verification standards apply to all content categories, including breaking news, where the pressure of speed must not be used as a justification for publishing unverified information.`,
            `Before publication, editorial staff must:`,
          ],
          list: [
            `Seek corroboration of factual claims from at least one independent and credible source, except where the information is clearly established and universally accepted.`,
            `Contact all individuals, organisations, or institutions against whom significant allegations or claims are being made, and provide a fair and reasonable opportunity to respond. Efforts to seek response must be documented.`,
            `Obtain and review primary documents or data wherever possible, rather than relying solely on secondary or reported accounts.`,
            `Critically evaluate the credibility, reliability, and potential conflicts of interest of all sources before publication.`,
          ],
        },
        {
          n: "4.2",
          title: "Corrections and Clarifications",
          body: [
            `CheckUpdate takes errors seriously. When a factual error is identified in published content — whether identified by editorial staff, a reader, or the subject of a story — it will be corrected promptly and transparently.`,
            `Our corrections practice:`,
          ],
          list: [
            `Corrections are published as soon as possible after an error is confirmed. They are not delayed to minimise visibility.`,
            `The original article is updated to reflect the correct information. A corrections note is appended to the article, clearly stating what was incorrect, what the correct information is, and when the correction was made.`,
            `Significant errors that materially affected the substance or meaning of a published article will be noted prominently and, in exceptional cases, may result in a standalone correction or retraction notice.`,
            `Corrections do not remove the original record of an article. Transparency requires that readers understand the correction in context.`,
            `Clarifications — where a statement was technically accurate but potentially misleading — may also be published at editorial discretion.`,
          ],
        },
      ],
    },
    {
      n: "5",
      title: "Source Transparency and Protection",
      sub: [
        {
          n: "5.1",
          title: "Named and Anonymous Sources",
          body: [
            `CheckUpdate's default standard is to identify sources by name and affiliation. The use of anonymous sources is permitted where:`,
          ],
          list: [
            `The source would face genuine risk of harm — including professional, personal, physical, or legal consequences — if identified.`,
            `The information provided is material to the public interest and cannot be obtained through other identifiable means.`,
            `The editorial team has verified the source's identity, credibility, and the accuracy of the information they have provided.`,
          ],
          after: [
            `Where anonymous sources are used, the article must provide readers with sufficient contextual information to assess the credibility of the source, even if the individual's identity is not disclosed.`,
          ],
        },
        {
          n: "5.2",
          title: "Protection of Confidential Sources",
          body: [
            `CheckUpdate regards the protection of confidential sources as a fundamental journalistic obligation and a cornerstone of press freedom. No member of CheckUpdate's editorial team will reveal the identity of a confidential source without the source's explicit and informed consent, except where required by a direct and binding court order following exhaustion of all available legal challenges.`,
            `Editorial staff must not make promises of confidentiality lightly, and all such undertakings must be documented and communicated to senior editorial leadership before publication.`,
          ],
        },
      ],
    },
    {
      n: "6",
      title: "Impartiality and Opinion",
      sub: [
        {
          n: "6.1",
          title: "News Reporting",
          body: [
            `CheckUpdate's news reporting aims to be impartial, fair, and balanced. News journalists should present verifiable facts, include all materially relevant perspectives, and avoid expressing personal opinion in their reporting. Where opinions are presented in news articles, they must be clearly attributed and contextualised.`,
            `Impartiality does not require false equivalence. CheckUpdate does not treat empirically established facts — including scientific consensus — as matters requiring equal representation from fringe or unsupported viewpoints.`,
          ],
        },
        {
          n: "6.2",
          title: "Opinion, Analysis, and Commentary",
          body: [
            `CheckUpdate publishes opinion pieces, analysis, and commentary that represent the views of named contributors. These pieces are clearly labelled as opinion or analysis and are presented in distinct sections of the Platform.`,
            `The publication of an opinion piece does not imply endorsement by CheckUpdate. Opinion contributors are free to express views that differ from CheckUpdate's own editorial positions, provided that their contributions comply with this Editorial Policy, our Terms and Conditions, and applicable law.`,
            `CheckUpdate reserves the right to decline to publish, or to edit, any opinion piece that contains factual inaccuracies, defamatory material, incitement, or content that would otherwise violate applicable standards or law.`,
          ],
        },
      ],
    },
    {
      n: "7",
      title: "Conflicts of Interest",
      body: [
        `CheckUpdate requires all editorial staff and contributors to disclose any actual, potential, or perceived conflicts of interest that may affect, or appear to affect, their editorial work. A conflict of interest exists wherever a journalist's personal, professional, or financial interests may compromise — or appear to compromise — their editorial independence or objectivity.`,
        `Editorial staff must not:`,
      ],
      list: [
        `Accept gifts, payments, hospitality, or any other benefit from sources, subjects of stories, advertisers, or any party with a material interest in the coverage.`,
        `Accept paid employment, consultancy, or other remuneration from organisations they are responsible for covering editorially, without prior disclosure to and approval from senior editorial leadership.`,
        `Use information obtained in the course of their journalistic work for personal financial gain.`,
        `Engage in political activities that may compromise their ability to report impartially on political matters.`,
      ],
      after: [
        `Where a conflict of interest is identified and cannot be resolved through reassignment or recusal, CheckUpdate may disclose the conflict to readers at its editorial discretion.`,
      ],
    },
    {
      n: "8",
      title: "Diversity, Representation, and Inclusion",
      body: [
        `CheckUpdate is committed to reflecting the full diversity of the communities it serves, both in the stories it tells and in the voices it amplifies. Our editorial teams are expected to:`,
      ],
      list: [
        `Seek out and include perspectives from communities that are often underrepresented in mainstream media coverage, including women, young people, people with disabilities, rural communities, and marginalised groups.`,
        `Ensure that story selection, framing, and sourcing reflect the breadth of Nigeria's and Africa's social, economic, cultural, and geographic diversity.`,
        `Avoid stereotyping, reductive characterisations, or coverage that reinforces systemic biases, whether based on gender, ethnicity, religion, age, disability, sexual orientation, or socioeconomic status.`,
        `Apply consistent editorial standards across all communities, groups, and individuals, irrespective of their identity or perceived status.`,
      ],
    },
    {
      n: "9",
      title: "Privacy and the Public Interest",
      body: [
        `CheckUpdate respects the right to privacy of all individuals. In our journalistic work, we recognise that individuals — particularly private individuals who have not sought public attention — are entitled to a sphere of privacy that should not be intruded upon without compelling justification.`,
        `Privacy may be overridden only where:`,
      ],
      list: [
        `There is a clear and demonstrable public interest in disclosure that outweighs the individual's reasonable expectation of privacy.`,
        `The information cannot be obtained through less intrusive means.`,
        `The privacy intrusion is proportionate to the journalistic purpose it serves.`,
      ],
      after: [
        `Public figures — including politicians, business leaders, public officials, and individuals who have voluntarily entered public life — have a reduced expectation of privacy with respect to the exercise of their public roles and responsibilities. However, even public figures retain a protected sphere of private life, particularly in relation to their health, family members who have not sought public attention, and personal relationships not directly relevant to their public role.`,
        `CheckUpdate will not publish material obtained through illegal means, including material obtained through hacking, unlawful surveillance, or unauthorised interception.`,
      ],
    },
    {
      n: "10",
      title: "Reporting on Vulnerable Individuals and Sensitive Topics",
      body: [
        `CheckUpdate applies heightened care when reporting on stories involving vulnerable individuals or sensitive subject matter. This includes, but is not limited to, reporting on:`,
      ],
      list: [
        `Minors and children — CheckUpdate does not publish identifying information about minors involved in criminal proceedings, child protection matters, or other sensitive contexts without appropriate legal and ethical justification.`,
        `Victims of crime, abuse, or trauma — Individuals who have suffered harm are treated with sensitivity and dignity. CheckUpdate does not re-traumatise victims through gratuitous or unnecessarily detailed reporting.`,
        `Mental health and suicide — CheckUpdate follows established responsible reporting guidelines in its coverage of suicide, self-harm, and mental health issues. Reporting avoids graphic detail, sensationalism, or the glamorisation of self-destructive behaviour.`,
        `Religious and ethnic communities — CheckUpdate reports on matters of faith, ethnicity, and culture with accuracy, sensitivity, and respect, avoiding generalisations and ensuring that communities are represented fairly and contextually.`,
        `Electoral and political coverage — CheckUpdate upholds robust standards of fairness and accuracy in electoral and political reporting, in recognition of the influence that media coverage can have on democratic processes.`,
      ],
    },
    {
      n: "11",
      title: "Sponsored Content and Native Advertising",
      body: [
        `CheckUpdate may publish sponsored content, branded content, and native advertising on behalf of commercial partners. All such material is clearly and prominently identified as sponsored or paid content, using labels that are transparent and unambiguous to readers. Sponsored content is produced separately from CheckUpdate's independent editorial output.`,
        `CheckUpdate's commercial partnerships do not influence the editorial standards applied to independently commissioned journalism. Sponsored content must comply with applicable advertising standards legislation, including the requirements of Nigeria's Advertising Regulatory Council of Nigeria (ARCON).`,
        `Editorial staff may not be involved in the creation or approval of sponsored content that relates to organisations, industries, or individuals they are editorially responsible for covering.`,
      ],
    },
    {
      n: "12",
      title: "Social Media and Digital Publishing Standards",
      body: [
        `CheckUpdate's editorial standards extend to all content published through CheckUpdate's official social media accounts, newsletters, podcasts, video productions, and all other digital formats.`,
        `Editorial staff who represent CheckUpdate in any public digital forum — including personal social media accounts used for journalistic purposes — are expected to:`,
      ],
      list: [
        `Maintain the same standards of accuracy, fairness, and professionalism that apply to their published work.`,
        `Clearly distinguish between content published on behalf of CheckUpdate and content expressing their personal views.`,
        `Avoid language or conduct that would bring CheckUpdate into disrepute or undermine public trust in its editorial independence.`,
      ],
      after: [
        `Content shared on social media platforms is considered an extension of CheckUpdate's editorial product and must comply with this Policy.`,
      ],
    },
    {
      n: "13",
      title: "Enforcement and Accountability",
      body: [
        `Responsibility for upholding this Editorial Policy rests with all members of CheckUpdate's editorial team, under the oversight of the Editor-in-Chief and senior editorial leadership.`,
        `Suspected breaches of this Policy by CheckUpdate staff or contributors should be raised with the Editor-in-Chief or, where appropriate, with CheckUpdate's management. Concerns raised in good faith will be treated seriously and investigated promptly.`,
        `CheckUpdate welcomes feedback from readers on its editorial performance. Readers who wish to raise a concern, query a specific story, or request a correction may do so using the contact details set out in Section 14 of this Policy.`,
        `Significant editorial complaints will be reviewed by senior editorial leadership. Where a complaint relates to a potential legal matter, it will be referred to CheckUpdate's legal advisors.`,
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
        <li
          key={i}
          style={{
            color: subtext,
            lineHeight: 1.7,
            marginBottom: "0.6rem",
            paddingLeft: "0.3rem",
          }}
        >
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
          <Link to="/">
            <img src={Logo} alt="CheckUpdate" style={{ height: "24px", width: "auto" }} />
          </Link>
          <button
            onClick={() => setDark(!dark)}
            className="p-2 text-red-600 hover:scale-110 transition-transform"
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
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
            Editorial Policy
          </h1>
          <p style={{ fontStyle: "italic", color: subtext, margin: 0 }}>Last Updated: June 2025</p>
        </div>

        {sections.map((s) => (
          <section key={s.n} style={{ marginBottom: "2.5rem" }}>
            <h2 style={h2Style}>
              {numBadge(s.n)} {s.title}
            </h2>

            {s.body && s.body.map((p, i) => <p key={i} style={pStyle}>{p}</p>)}

            {s.table && (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "0.5rem" }}>
                  <thead>
                    <tr>
                      <th
                        style={{
                          textAlign: "left",
                          padding: "0.75rem 1rem",
                          background: "#ba0014",
                          color: "#ffffff",
                          fontSize: "0.85rem",
                          fontWeight: 700,
                          borderRadius: "8px 0 0 0",
                        }}
                      >
                        Principle
                      </th>
                      <th
                        style={{
                          textAlign: "left",
                          padding: "0.75rem 1rem",
                          background: "#ba0014",
                          color: "#ffffff",
                          fontSize: "0.85rem",
                          fontWeight: 700,
                          borderRadius: "0 8px 0 0",
                        }}
                      >
                        Commitment
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {principles.map((p, i) => (
                      <tr key={p.name} style={{ background: i % 2 === 0 ? bgAlt : "transparent" }}>
                        <td
                          style={{
                            padding: "0.75rem 1rem",
                            fontWeight: 700,
                            color: "#dc2626",
                            verticalAlign: "top",
                            borderBottom: `1px solid ${border}`,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {p.name}
                        </td>
                        <td
                          style={{
                            padding: "0.75rem 1rem",
                            color: subtext,
                            verticalAlign: "top",
                            borderBottom: `1px solid ${border}`,
                            fontSize: "0.92rem",
                            lineHeight: 1.6,
                          }}
                        >
                          {p.commitment}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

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
          <h2 style={h2Style}>{numBadge("14")} Contact the Editorial Team</h2>
          <p style={pStyle}>
            For editorial enquiries, story pitches, corrections requests, or complaints relating to editorial content, please contact us at:
          </p>
          <p style={{ ...pStyle, fontWeight: 700, color: text }}>
            Company Name: CheckUpdate Digital Media Limited
          </p>
          <ul style={{ listStyle: "none", padding: 0, margin: "0 0 1rem 0", color: subtext, lineHeight: 1.9 }}>
            <li>Editorial Contact Email: [editorial@checkupdate.com — Placeholder]</li>
            <li>Editor-in-Chief: [Name — Placeholder]</li>
            <li>General Correspondence: [Registered Business Address — Placeholder]</li>
          </ul>
          <p style={pStyle}>
            We are committed to responding to all editorial enquiries and reader concerns in a timely and constructive manner.
          </p>
        </section>

        <p style={{ textAlign: "center", fontStyle: "italic", color: subtext, fontSize: "0.85rem", marginTop: "3rem" }}>
          © 2025 CheckUpdate Digital Media Limited. All rights reserved.
          <br />
          This Editorial Policy was last reviewed and updated in June 2025.
        </p>
      </div>
    </div>
  );
}