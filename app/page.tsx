import Image from "next/image";
import Link from "next/link";
import {
  ArrowDownToLine, ArrowRight, AudioLines, Camera, Check, CircleHelp, Clock3,
  Disc3, Ear, Gauge, Headphones, House, Layers3, Maximize2, Mic, Monitor,
  Palette, Play, Plus, Repeat2, ScanLine, ShieldCheck, SlidersHorizontal,
  Sparkles, Volume2, WandSparkles, Workflow,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { LandingMotion, Reveal } from "@/components/landing-motion";
import { ScreenshotGallery } from "@/components/screenshot-gallery";
import { getPrices } from "@/lib/pricing";

const freeFeatures = [
  { icon: SlidersHorizontal, title: "Per-app audio", text: "Set the volume for each app, switch devices, play through a second output, and see what made a sound." },
  { icon: Ear, title: "Hearing protection", text: "Set a maximum volume and soften sudden spikes while you listen." },
  { icon: Disc3, title: "Music Studio", text: "Play your local music, build a listening session around your mood, or mix tracks on two decks." },
  { icon: House, title: "Home", text: "See what’s playing, what’s making sound, and your live audio levels at a glance." },
  { icon: Play, title: "Soundi Player", text: "Open your audio and video files in a dedicated media player." },
];

const proFeatures = [
  { icon: Mic, title: "Voice Studio", text: "Remove background noise and send your cleaner voice to calls with a virtual microphone." },
  { icon: AudioLines, title: "Enhance", text: "Shape your sound with EQ, bass and voice boosts, or a system-wide equalizer." },
  { icon: Layers3, title: "Modes", text: "Switch between focus, gaming, movies, meetings, or a mode you’ve made yourself." },
  { icon: Workflow, title: "Automation", text: "Set rules that change your sound when the right app, device, or time triggers them." },
  { icon: Headphones, title: "Voice", text: "Focus your microphone, turn other sound down for voice messages, and play clips from a soundboard." },
  { icon: WandSparkles, title: "Assistant", text: "Ask for a sound change in your own words. Press Ctrl+Alt+J to open the command bar." },
];

const playerFeatures = [
  { icon: Play, text: "Resume playback" },
  { icon: Repeat2, text: "A–B loop" },
  { icon: Gauge, text: "Playback speed" },
  { icon: Camera, text: "Video snapshots" },
  { icon: Clock3, text: "Sleep timer" },
  { icon: ArrowRight, text: "Send to Soundi" },
];

const roadmap = [
  { icon: ScanLine, title: "Song recognition", text: "Identify the track you’re hearing." },
  { icon: Sparkles, title: "More on-device AI", text: "More ways to control audio locally." },
  { icon: Palette, title: "More themes", text: "More colours for your workspace." },
  { icon: Monitor, title: "macOS", text: "A macOS version is planned for later." },
];

const faqs = [
  { question: "Is Soundi safe to use?", answer: "Soundi uses Windows audio controls for everyday mixing. Hearing tools can limit the system volume and soften sudden spikes. The volume setting cannot measure the sound pressure reaching your ears." },
  { question: "Do I need administrator access?", answer: "You can install and use Soundi with a standard Windows account. Windows asks for administrator approval when you install the optional VB-CABLE driver." },
  { question: "What is VB-CABLE?", answer: "VB-CABLE is a free virtual audio driver from VB-Audio. It’s optional and enables audio routing for tools such as the virtual microphone and System EQ. The Windows installer offers it as an extra." },
  { question: "How do I activate Soundi Pro?", answer: "Open Soundi, choose Upgrade to Pro, then enter your license key and the email address you used at checkout. Connect to the internet for the first activation." },
  { question: "Can I move my key to a new PC?", answer: <>Yes. <Link href="/contact">Contact Soundi support</Link> for help moving your activation. Each key can be active on one PC at a time.</> },
  { question: "How do refunds work?", answer: <>See the <Link href="/refunds">refund policy</Link> and contact support with the email address you used for your purchase.</> },
  { question: "Which versions of Windows are supported?", answer: <>Soundi 7.0 is tested on 64-bit Windows 11. Its runtime also supports 64-bit Windows 10, version 1809 and later. Audio features can depend on your Windows build and device drivers. <a href="https://doc.qt.io/qt-6.12/windows.html">Qt’s Windows requirements</a></> },
  { question: "Can I use Soundi offline?", answer: "Yes. The audio tools run locally, and your Pro activation stays on your PC once it’s activated. Online features such as web streams and optional cloud services need a connection." },
  { question: "Does Soundi upload my audio?", answer: <>Mixing, hearing protection, and standard voice processing keep audio on your PC. You can choose to enable optional cloud speech for Assistant commands. See the <Link href="/privacy">privacy policy</Link> for details.</> },
];

function FeatureCard({ feature }: { feature: { icon: LucideIcon; title: string; text: string } }) {
  const Icon = feature.icon;
  return (
    <article className="feature-card">
      <span className="feature-icon"><Icon size={21} aria-hidden="true" /></span>
      <div>
        <h4>{feature.title}</h4>
        <p>{feature.text}</p>
      </div>
    </article>
  );
}

function Wave() {
  return (
    <div className="hero-wave pointer-events-none" aria-hidden="true">
      {Array.from({ length: 62 }, (_, index) => <span key={index} />)}
    </div>
  );
}

function SectionHeading({ label, title, children }: { label?: string; title: string; children?: ReactNode }) {
  return (
    <div className="section-heading">
      {label && <p className="section-label">{label}</p>}
      <h2>{title}</h2>
      {children && <p className="section-intro">{children}</p>}
    </div>
  );
}

function Included({ children }: { children: ReactNode }) {
  return <li><Check size={17} aria-hidden="true" /> <span>{children}</span></li>;
}

function Pricing() {
  const { TND, EUR } = getPrices();
  const price = TND ?? EUR;
  return (
    <section className="site-section pricing-section" id="pricing">
      <div className="site-shell">
        <Reveal>
          <SectionHeading label="Pricing" title="Start free. Upgrade anytime.">
            Soundi Pro is a one-time purchase. One key = one PC.
          </SectionHeading>
          <div className="pricing-grid">
            <article className="price-card panel">
              <div className="price-title"><Volume2 size={20} aria-hidden="true" /><h3>Soundi Free</h3></div>
              <p className="price-value">Free</p>
              <p className="price-detail">No license key required.</p>
              <ul className="price-list">
                <Included>Home and per-app audio controls</Included>
                <Included>Hearing protection</Included>
                <Included>Music Studio and Soundi Player</Included>
              </ul>
              <a className="button button-secondary" href="/download"><ArrowDownToLine size={17} aria-hidden="true" /> Download for Windows</a>
            </article>
            <article className="price-card price-card-pro panel">
              <div className="price-title"><Sparkles size={20} aria-hidden="true" /><h3>Soundi Pro</h3></div>
              <p className={price ? "price-value" : "price-value price-unavailable"}>
                {price?.label ?? "Price to be announced"}
                {TND && EUR && <span className="price-alternate">/ {EUR.label}</span>}
              </p>
              <p className="price-detail">One-time payment for one Windows PC.</p>
              <ul className="price-list">
                <Included>Everything in Soundi Free</Included>
                <Included>Voice Studio, Enhance, and Modes</Included>
                <Included>Automation, Voice, and Assistant</Included>
              </ul>
              <Link className="button button-primary" href="/buy">Get Pro <ArrowRight size={17} aria-hidden="true" /></Link>
            </article>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <LandingMotion>
      <main>
        <section className="hero" aria-labelledby="hero-heading">
          <div className="hero-aura" aria-hidden="true" />
          <div className="site-shell hero-content isolate">
            <div className="hero-copy">
              <p className="hero-version"><span aria-hidden="true" /> Soundi 7.0 for Windows</p>
              <h1 id="hero-heading">Your sound, <em>your way</em></h1>
              <p>Control the volume of every app, protect your hearing, and play your music. All from one place on Windows.</p>
              <div className="hero-actions">
                <a href="/download" className="button button-primary">
                  <ArrowDownToLine size={19} aria-hidden="true" /> Download for Windows
                </a>
                <Link href="/buy" className="button button-secondary">
                  Get Pro <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="hero-stage">
              <Wave />
              <ScreenshotGallery />
            </div>
          </div>
        </section>

        <section className="site-section feature-section site-shell" id="features">
          <Reveal>
            <SectionHeading label="Features" title="Take control of what you hear.">
              Mix the apps you use, look after your ears, and make room for the music you love.
            </SectionHeading>
          </Reveal>
          <div className="feature-group">
            <div className="feature-group-title">
              <span className="plan-icon"><Volume2 size={17} aria-hidden="true" /></span>
              <h3>Soundi Free</h3>
            </div>
            <div className="feature-grid free-feature-grid">
              {freeFeatures.map((feature) => (
                <Reveal key={feature.title}><FeatureCard feature={feature} /></Reveal>
              ))}
            </div>
          </div>
          <div className="feature-group pro-features">
            <div className="feature-group-title">
              <span className="plan-icon"><Sparkles size={17} aria-hidden="true" /></span>
              <h3>Soundi Pro</h3>
            </div>
            <div className="feature-grid">
              {proFeatures.map((feature) => (
                <Reveal key={feature.title}><FeatureCard feature={feature} /></Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="site-section site-shell player-section" id="player">
          <Reveal>
            <div className="player-panel">
              <div className="player-copy">
                <Image src="/brand/soundi-player.png" width={58} height={58} alt="" sizes="58px" />
                <h2>Soundi Player</h2>
                <p>Play audio, video, and streams, from MP3 and FLAC to MP4 and MKV. Select Soundi Player in the Windows installer to add it.</p>
                <ul className="player-feature-list">
                  {playerFeatures.map(({ icon: Icon, text }) => (
                    <li key={text}><Icon size={16} aria-hidden="true" /> {text}</li>
                  ))}
                </ul>
                <a href="/download" className="button button-secondary">Get Soundi Player <ArrowDownToLine size={16} aria-hidden="true" /></a>
              </div>
              <div className="min-w-0">
                <div className="player-window">
                  <div className="gallery-titlebar">
                    <span>Soundi Player</span>
                    <a className="screenshot-expand" href="/screenshots/soundi-player.webp"
                      target="_blank" rel="noopener noreferrer" title="Open full-size screenshot"
                      aria-label="Open the full-size Soundi Player screenshot in a new tab">
                      <Maximize2 size={15} aria-hidden="true" />
                    </a>
                  </div>
                  <Image
                    src="/screenshots/soundi-player.webp"
                    alt="Soundi Player with its video panel and playback controls."
                    width={2880}
                    height={1920}
                    quality={95}
                    sizes="(max-width: 640px) calc(100vw - 84px), (max-width: 1320px) 42vw, 570px"
                  />
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        <Pricing />

        <section className="site-section site-shell roadmap-section" id="roadmap">
          <Reveal>
            <SectionHeading label="Roadmap" title="Coming soon.">
              These features are planned and are currently unavailable.
            </SectionHeading>
            <div className="roadmap-grid">
              {roadmap.map(({ icon: Icon, title, text }) => (
                <article className="roadmap-card" key={title}>
                  <Icon size={22} aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </Reveal>
        </section>

        <section className="site-section site-shell faq-section" id="faq">
          <Reveal className="faq-copy">
            <SectionHeading label="Support" title="Frequently asked questions" />
            <Link className="text-link" href="/contact"><CircleHelp size={17} aria-hidden="true" /> Contact support <ArrowRight size={16} aria-hidden="true" /></Link>
          </Reveal>
          <Reveal className="faq-list">
            {faqs.map(({ question, answer }) => (
              <details key={question}>
                <summary>{question}<Plus size={18} aria-hidden="true" /></summary>
                <p>{answer}</p>
              </details>
            ))}
          </Reveal>
        </section>

        <div className="site-shell last-call">
          <ShieldCheck size={18} aria-hidden="true" /> Audio processing stays on your PC by default.
          <Link href="/privacy" className="text-link">Privacy policy <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      </main>
    </LandingMotion>
  );
}
