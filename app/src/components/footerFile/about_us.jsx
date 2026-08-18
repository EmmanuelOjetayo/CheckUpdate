import React, { useState } from "react";
import Footer from "../footer";
import { Sun, Moon } from "lucide-react";
import { Link } from "react-router-dom";
import Logo from "../../assets/loading-logo.png";

const fontFamily = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

// CheckUpdate — About Us
// Colors:
// Primary Accent Red:  #ba0014
// Secondary/Alert Red: #dc2626
// Dark Mode Background: #0a0505 / #0f1113
// Light Mode Background: #ffffff

export default function AboutUs() {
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

  const values = [
    {
      label: "Truth",
      desc: "We pursue and publish the truth, even when it is inconvenient or uncomfortable. We do not allow commercial pressures, editorial convenience, or fear to distort the facts.",
    },
    {
      label: "Relevance",
      desc: "We cover the stories that matter to the communities we serve — locally, nationally, and globally — with depth, context, and cultural intelligence.",
    },
    {
      label: "Inclusion",
      desc: "We amplify voices that are often unheard. Our journalism reflects the full spectrum of African life, identity, and experience.",
    },
    {
      label: "Innovation",
      desc: "We embrace new storytelling formats, digital tools, and platforms to reach audiences where they are and deliver news in the most engaging and accessible way possible.",
    },
    {
      label: "Accountability",
      desc: "We hold power to account — from government to business to institutions — and we hold ourselves to the same standard we apply to others.",
    },
  ];

  const coverage = [
    {
      title: "Breaking News",
      desc: "Immediate, verified reporting on developments of national and international significance.",
    },
    {
      title: "Investigative Journalism",
      desc: "In-depth, original reporting that exposes wrongdoing, systemic failures, and untold stories in the public interest.",
    },
    {
      title: "Politics and Governance",
      desc: "Comprehensive coverage of Nigeria's political landscape, including electoral processes, legislative developments, policy analysis, and accountability reporting.",
    },
    {
      title: "Business and Economy",
      desc: "Reporting on Nigeria's economic environment, market movements, entrepreneurship, investment, trade, and financial policy.",
    },
    {
      title: "Technology and Innovation",
      desc: "Coverage of the African tech ecosystem, digital transformation, startups, and the future of work.",
    },
    {
      title: "Entertainment and Culture",
      desc: "News, reviews, and features spanning Nollywood, Afrobeats, fashion, arts, and Nigeria's vibrant creative economy.",
    },
    {
      title: "Lifestyle and Wellbeing",
      desc: "Thoughtful content on health, education, family, personal finance, career development, and the everyday lives of Nigerians.",
    },
    {
      title: "Sports",
      desc: "Coverage of Nigerian and African sporting achievement across football, athletics, and emerging disciplines.",
    },
    {
      title: "Diaspora",
      desc: "Stories that connect and reflect the experiences of the Nigerian and African diaspora worldwide.",
    },
  ];

  const sectionTitleStyle = {
    fontSize: "1.5rem",
    fontWeight: 800,
    color: text,
    margin: "0 0 1rem 0",
    paddingBottom: "0.6rem",
    borderBottom: `2px solid #ba0014`,
    display: "inline-block",
  };

  const pStyle = {
    color: subtext,
    lineHeight: 1.75,
    fontSize: "1rem",
    margin: "0 0 1rem 0",
  };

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
          background: dark
            ? "rgba(10,5,5,0.85)"
            : "rgba(255,255,255,0.9)",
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
            About Us
          </h1>
          <p style={{ fontStyle: "italic", color: subtext, margin: 0 }}>
            CheckUpdate Digital Media Limited
          </p>
        </div>

        {/* Who We Are */}
        <section style={{ marginBottom: "2.5rem" }}>
          <h2 style={sectionTitleStyle}>Who We Are</h2>
          <p style={pStyle}>
            CheckUpdate is a modern digital news, media, and entertainment platform dedicated to delivering accurate, timely, engaging, and culturally relevant content to audiences across Nigeria, Africa, and the world.
          </p>
          <p style={pStyle}>
            We are a digital-first newsroom built for a generation that consumes news differently — on mobile devices, social media feeds, newsletters, and video platforms. CheckUpdate brings together breaking news, investigative journalism, political analysis, business insights, technology trends, entertainment coverage, lifestyle content, and human-interest stories in a single, connected media experience.
          </p>
          <p style={pStyle}>
            CheckUpdate Digital Media Limited is registered and headquartered in Nigeria. We serve Nigerian communities at home and in the diaspora, as well as African and global audiences who want to understand Africa on its own terms — in full colour, without filter.
          </p>
          <blockquote
            style={{
              borderLeft: `3px solid #ba0014`,
              margin: "1.5rem 0",
              padding: "0.5rem 0 0.5rem 1.25rem",
              fontStyle: "italic",
              fontWeight: 700,
              color: text,
              background: bgAlt,
              borderRadius: "0 6px 6px 0",
            }}
          >
            "We are more than a source of news. We are a catalyst for connection, creativity, and positive change."
          </blockquote>
        </section>

        {/* Our Mission */}
        <section style={{ marginBottom: "2.5rem" }}>
          <h2 style={sectionTitleStyle}>Our Mission</h2>
          <p style={pStyle}>
            CheckUpdate's mission is simple: to inform, inspire, and empower.
          </p>
          <p style={pStyle}>
            We believe that access to accurate, well-reported, and contextually rich information is a democratic right, not a privilege. We believe that journalism, done well, changes things — it holds the powerful to account, gives voice to the marginalised, sparks public debate, and builds the shared understanding that makes communities stronger.
          </p>
          <p style={pStyle}>
            We are building a media organisation that Nigerians and Africans can trust — one that speaks to their realities, reflects their ambitions, and takes their intelligence seriously.
          </p>
        </section>

        {/* Our Vision */}
        <section style={{ marginBottom: "2.5rem" }}>
          <h2 style={sectionTitleStyle}>Our Vision</h2>
          <p style={pStyle}>
            Our vision is to become Africa's most trusted, most read, and most impactful digital news platform — a media company that doesn't just report the African story but actively shapes the narrative around African progress, potential, and possibility.
          </p>
          <p style={pStyle}>
            We see a future where CheckUpdate is a household name — the first destination Nigerians and Africans turn to when they want to understand what is happening in their country, their continent, and their world. A platform that is as much a part of daily life as the morning commute.
          </p>
        </section>

        {/* What We Cover */}
        <section style={{ marginBottom: "2.5rem" }}>
          <h2 style={sectionTitleStyle}>What We Cover</h2>
          <p style={pStyle}>
            CheckUpdate's editorial coverage spans a broad and deliberately curated range of subjects. Our content categories include:
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "1rem",
              marginTop: "1rem",
            }}
          >
            {coverage.map((c) => (
              <div
                key={c.title}
                style={{
                  background: bgAlt,
                  border: `1px solid ${border}`,
                  borderRadius: "10px",
                  padding: "1rem 1.1rem",
                }}
              >
                <div
                  style={{
                    color: "#dc2626",
                    fontWeight: 700,
                    fontSize: "0.95rem",
                    marginBottom: "0.4rem",
                  }}
                >
                  {c.title}
                </div>
                <div style={{ color: subtext, fontSize: "0.88rem", lineHeight: 1.6 }}>
                  {c.desc}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Our Values */}
        <section style={{ marginBottom: "2.5rem" }}>
          <h2 style={sectionTitleStyle}>Our Values</h2>
          <p style={pStyle}>
            Everything we do at CheckUpdate is anchored in five core values that guide our journalism and our organisational culture.
          </p>
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                marginTop: "0.5rem",
              }}
            >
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
                    Value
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
                    What It Means at CheckUpdate
                  </th>
                </tr>
              </thead>
              <tbody>
                {values.map((v, i) => (
                  <tr
                    key={v.label}
                    style={{
                      background: i % 2 === 0 ? bgAlt : "transparent",
                    }}
                  >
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
                      {v.label}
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
                      {v.desc}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Editorial Standards */}
        <section style={{ marginBottom: "2.5rem" }}>
          <h2 style={sectionTitleStyle}>Our Editorial Standards</h2>
          <p style={pStyle}>
            CheckUpdate operates under a rigorous Editorial Policy that governs all content produced under our brand. Our journalists and contributors are required to adhere to the highest standards of accuracy, fairness, transparency, and independence.
          </p>
          <p style={pStyle}>
            We do not publish unverified claims. We do not allow advertisers or commercial partners to influence our editorial output. We correct our errors promptly and transparently. We treat our sources — and our readers — with respect.
          </p>
          <p style={pStyle}>
            Our full Editorial Policy is available on the Platform and sets out in detail the principles that guide our newsroom.
          </p>
        </section>

        {/* Our People */}
        <section style={{ marginBottom: "2.5rem" }}>
          <h2 style={sectionTitleStyle}>Our People</h2>
          <p style={pStyle}>
            CheckUpdate is powered by a team of journalists, editors, photographers, videographers, data analysts, product builders, and digital strategists who share a common belief: that great journalism matters, and that Africa's stories deserve to be told with the craft and rigour they command.
          </p>
          <p style={pStyle}>
            Our editorial team brings together experience from Nigeria's leading newsrooms and digital media organisations, alongside emerging talent committed to shaping the next chapter of African media. We invest in the development, training, and wellbeing of our people because we know that our journalism is only as strong as the individuals who produce it.
          </p>
          <p style={pStyle}>
            CheckUpdate is an equal opportunities employer. We are committed to building a newsroom that reflects the diversity of the communities we serve — in gender, background, geography, and perspective.
          </p>
        </section>

        {/* Advertising and Commercial Model */}
        <section style={{ marginBottom: "2.5rem" }}>
          <h2 style={sectionTitleStyle}>Our Advertising and Commercial Model</h2>
          <p style={pStyle}>
            CheckUpdate is supported through a combination of digital advertising, sponsored content, branded partnerships, subscription services, and event and media activations. All advertising and commercial relationships are managed independently of our editorial function.
          </p>
          <p style={pStyle}>
            We are transparent with our readers about the distinction between independent editorial content and paid or sponsored content, which is clearly labelled at all times.
          </p>
          <p style={pStyle}>
            CheckUpdate does not sell reader data to third parties. Our relationship with our audience is built on trust, and we take our data protection obligations seriously. Please refer to our Privacy Policy for full details of how we handle reader data.
          </p>
        </section>

        {/* A Note to Our Readers */}
        <section style={{ marginBottom: "2.5rem" }}>
          <h2 style={sectionTitleStyle}>A Note to Our Readers</h2>
          <p style={pStyle}>
            CheckUpdate exists because of you. Every story we publish, every correction we make, every difficult investigation we pursue — we do it for the reader. Your trust is our most valuable asset, and we never take it for granted.
          </p>
          <p style={pStyle}>
            We welcome your feedback. If you have a story tip, an editorial concern, a correction to report, or simply a thought you'd like to share, we want to hear from you. The contact details for our editorial team are provided below.
          </p>
          <blockquote
            style={{
              borderLeft: `3px solid #ba0014`,
              margin: "1.5rem 0",
              padding: "0.5rem 0 0.5rem 1.25rem",
              fontStyle: "italic",
              fontWeight: 700,
              color: text,
              background: bgAlt,
              borderRadius: "0 6px 6px 0",
            }}
          >
            "We are building the media organisation that Africa deserves — and we are just getting started."
          </blockquote>
        </section>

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
          <h2 style={{ ...sectionTitleStyle, marginBottom: "1rem" }}>Contact CheckUpdate</h2>
          <p style={pStyle}>
            For general enquiries, advertising, partnerships, or press contact, please reach us at:
          </p>
          <p style={{ ...pStyle, fontWeight: 700, color: text }}>
            Company Name: CheckUpdate Digital Media Limited
          </p>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, color: subtext, lineHeight: 1.9 }}>
            <li>Registered Business Address: [Registered Business Address — Placeholder]</li>
            <li>General Enquiries: [hello@checkupdate.com — Placeholder]</li>
            <li>Editorial Contact: [editorial@checkupdate.com — Placeholder]</li>
            <li>Advertising and Partnerships: [advertising@checkupdate.com — Placeholder]</li>
            <li>Press and Media Enquiries: [press@checkupdate.com — Placeholder]</li>
            <li>Social Media: [Instagram | Twitter/X | LinkedIn | Facebook — Placeholder]</li>
          </ul>
        </section>

        <p
          style={{
            textAlign: "center",
            fontStyle: "italic",
            color: subtext,
            fontSize: "0.85rem",
            marginTop: "3rem",
          }}
        >
          © 2025 CheckUpdate Digital Media Limited. All rights reserved.
        </p>
      </div>
    </div>
      <Footer />
    </>
  );
}