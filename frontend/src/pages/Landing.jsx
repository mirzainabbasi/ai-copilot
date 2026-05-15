import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiCheck, FiStar, FiCpu, FiShield, FiLayers, FiDownload, FiRepeat, FiZap, FiGrid, FiTrendingUp, FiDroplet, FiRefreshCw, FiUsers } from 'react-icons/fi';

const fadeUp = { initial: { opacity: 0, y: 30 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: 0.6 } };

function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-surface-700/50">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold">
          <span className="text-primary-400">◆</span>
          <span className="gradient-text">AI Copilot</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-surface-300 hover:text-white transition-colors px-4 py-2">Log In</Link>
          <Link to="/register" className="bg-primary-600 hover:bg-primary-500 px-5 py-2 rounded-lg font-medium transition-all glow-box">
            Get Started
          </Link>
        </div>
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center engineering-grid overflow-hidden pt-16">
      <div className="absolute inset-0 bg-gradient-to-b from-primary-500/5 via-transparent to-surface-950" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-500/5 rounded-full blur-3xl" />

      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
        <motion.div {...fadeUp}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-sm text-primary-300 mb-8">
            <FiCpu className="w-4 h-4" /> Engineering AI — Now in Beta
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-5xl md:text-7xl font-bold leading-tight mb-6"
        >
          Your AI Copilot for
          <br />
          <span className="gradient-text">Engineering Design</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="text-xl text-surface-400 max-w-2xl mx-auto mb-10"
        >
          Generate parametric CAD models, validate designs, run simulations, and export engineering files — all from natural language prompts.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-wrap justify-center gap-4"
        >
          <Link to="/register" className="bg-primary-600 hover:bg-primary-500 px-8 py-4 rounded-xl font-semibold text-lg transition-all glow-box flex items-center gap-2">
            Start Building <FiArrowRight />
          </Link>
          <a href="#demo" className="glass glass-hover px-8 py-4 rounded-xl font-semibold text-lg transition-all flex items-center gap-2">
            See How It Works <FiPlay className="w-5 h-5" />
          </a>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.8 }}
          className="mt-16 grid grid-cols-3 gap-8 max-w-2xl mx-auto"
        >
          {[
            { value: '10x', label: 'Faster Design' },
            { value: '99%', label: 'Accuracy' },
            { value: '5+', label: 'Export Formats' },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-3xl font-bold gradient-text">{stat.value}</div>
              <div className="text-surface-500 text-sm">{stat.label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

const FiPlay = (props) => <svg stroke="currentColor" fill="none" viewBox="0 0 24 24" {...props}><polygon points="5 3 19 12 5 21 5 3" fill="currentColor" /></svg>;

function Demo() {
  return (
    <section id="demo" className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <motion.div {...fadeUp} className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">From Prompt to CAD in Seconds</h2>
          <p className="text-surface-400 text-lg max-w-2xl mx-auto">Describe what you need, and our AI handles the engineering complexity.</p>
        </motion.div>

        <motion.div {...fadeUp} className="glass rounded-2xl overflow-hidden glow-box">
          <div className="grid md:grid-cols-2">
            <div className="p-8 border-r border-surface-700/50">
              <div className="flex items-center gap-2 mb-4 text-surface-400 text-sm">
                <FiZap className="w-4 h-4 text-primary-400" /> AI Prompt
              </div>
              <div className="space-y-4">
                <div className="glass rounded-xl p-4 border-primary-500/30 bg-primary-500/5">
                  <p className="text-primary-300 font-mono text-sm">"Design a load-bearing bracket for 200kg with 4 mounting holes"</p>
                </div>
                <div className="glass rounded-xl p-4 border-accent-500/30 bg-accent-500/5">
                  <p className="text-accent-300 font-mono text-sm">AI: "What material and safety factor? Recommended: Steel, SF=2.5"</p>
                </div>
                <div className="flex items-center gap-2 text-surface-500 text-sm">
                  <FiArrowRight className="w-4 h-4 text-primary-400" /> AI generates parametric CAD...
                </div>
              </div>
            </div>
            <div className="p-8 bg-surface-900/50">
              <div className="flex items-center gap-2 mb-4 text-surface-400 text-sm">
                <FiLayers className="w-4 h-4 text-accent-400" /> Generated Output
              </div>
              <div className="space-y-3 font-mono text-xs">
                {[
                  'Part Type: Bracket (Load-Bearing)',
                  'Material: Steel (A36)',
                  'Dimensions: 120x80x100mm',
                  'Thickness: 12mm',
                  'Holes: 4 x Ø10mm (Countersunk)',
                  'Fillets: R5 (All edges)',
                  'Safety Factor: 2.5 ✓',
                  'Max Load: 200kg ✓',
                  'Status: VALIDATION PASSED',
                ].map((line, i) => (
                  <div key={i} className={`flex items-center gap-2 ${i >= 7 ? 'text-accent-400' : 'text-surface-300'}`}>
                    {i >= 7 ? <FiCheck className="w-3 h-3" /> : <div className="w-3" />}
                    {line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

const features = [
  { icon: FiCpu, title: 'AI Engineering Chat', desc: 'Natural language interface that understands engineering requirements and generates parametric designs.' },
  { icon: FiLayers, title: 'Parametric CAD', desc: 'Dynamically generate brackets, plates, shafts, and hole patterns with full parametric control.' },
  { icon: FiShield, title: 'Design Validation', desc: 'AI-powered validation detects weak regions, stress concentrations, and manufacturing issues.' },
  { icon: FiTrendingUp, title: 'Simulation Assistant', desc: 'AI suggests relevant stress, thermal, fatigue, and modal analyses with recommended configurations.' },
  { icon: FiDownload, title: 'Multi-Format Export', desc: 'Export to STEP, STL, IGES, DXF, and OBJ with configurable units and tolerance.' },
  { icon: FiRepeat, title: 'Reverse Engineering', desc: 'Upload STL/OBJ meshes to detect planes, cylinders, holes and convert to parametric models.' },
];

function Features() {
  return (
    <section className="py-24 px-6 bg-surface-900/30">
      <div className="max-w-6xl mx-auto">
        <motion.div {...fadeUp} className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">Built for Modern Engineering</h2>
          <p className="text-surface-400 text-lg">Everything you need to accelerate your design workflow.</p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="glass rounded-xl p-6 glass-hover group"
            >
              <div className="w-12 h-12 rounded-lg bg-primary-500/10 flex items-center justify-center mb-4 group-hover:bg-primary-500/20 transition-all">
                <feature.icon className="w-6 h-6 text-primary-400" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-surface-400 text-sm leading-relaxed">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

const tiers = [
  {
    name: 'Starter', price: 'Free', desc: 'For individual engineers exploring AI-assisted design.',
    features: ['5 CAD generations/month', 'Basic AI chat', 'STEP/STL export', '3D viewer access', 'Community support'],
    cta: 'Get Started', popular: false,
  },
  {
    name: 'Professional', price: '$49', period: '/month', desc: 'For professional engineers and small teams.',
    features: ['Unlimited CAD generations', 'Advanced AI engineering chat', 'All export formats', 'Simulation suggestions', 'Design validation', 'Priority support', 'Version history'],
    cta: 'Start Free Trial', popular: true,
  },
  {
    name: 'Enterprise', price: '$149', period: '/month', desc: 'For organizations with advanced needs.',
    features: ['Everything in Professional', 'Reverse engineering module', 'API access', 'Custom AI model tuning', 'SSO & audit logs', 'Dedicated support', 'SLA guarantee'],
    cta: 'Contact Sales', popular: false,
  },
];

function Pricing() {
  return (
    <section className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <motion.div {...fadeUp} className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">Simple, Transparent Pricing</h2>
          <p className="text-surface-400 text-lg">Choose the plan that fits your engineering workflow.</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {tiers.map((tier, i) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.15 }}
              className={`relative rounded-2xl p-8 ${tier.popular ? 'glass gradient-border glow-box' : 'glass'}`}
            >
              {tier.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-600 text-xs font-semibold px-4 py-1 rounded-full">
                  Most Popular
                </div>
              )}
              <div className="mb-6">
                <h3 className="text-xl font-bold mb-1">{tier.name}</h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold">{tier.price}</span>
                  {tier.period && <span className="text-surface-400">{tier.period}</span>}
                </div>
                <p className="text-surface-500 text-sm mt-2">{tier.desc}</p>
              </div>
              <ul className="space-y-3 mb-8">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-surface-300">
                    <FiCheck className="w-4 h-4 text-accent-400 mt-0.5 flex-shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/register"
                className={`block text-center py-3 rounded-xl font-semibold transition-all ${tier.popular ? 'bg-primary-600 hover:bg-primary-500 glow-box' : 'glass glass-hover'}`}
              >
                {tier.cta}
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

const testimonials = [
  { name: 'Dr. Sarah Chen', role: 'Senior Mechanical Engineer', company: 'Aerospace Corp', quote: 'AI Copilot reduced our bracket design time from 3 days to 2 hours. The validation engine catches issues we used to miss.' },
  { name: 'Marcus Rivera', role: 'Product Design Lead', company: 'Robotics Startup', quote: 'The parametric CAD generation is incredible. We iterate through designs 10x faster than traditional CAD workflows.' },
  { name: 'Emily Nakamura', role: 'R&D Engineer', company: 'Industrial Auto', quote: 'Finally, an AI that understands engineering constraints. The simulation suggestions are remarkably accurate.' },
];

function Testimonials() {
  return (
    <section className="py-24 px-6 bg-surface-900/30">
      <div className="max-w-6xl mx-auto">
        <motion.div {...fadeUp} className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4">Trusted by Engineers</h2>
          <p className="text-surface-400 text-lg">See how teams are transforming their design process.</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="glass rounded-xl p-6"
            >
              <div className="flex text-yellow-400 gap-1 mb-4">{[...Array(5)].map((_, i) => <FiStar key={i} className="w-4 h-4 fill-current" />)}</div>
              <p className="text-surface-300 mb-6 leading-relaxed">"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center text-primary-400 font-bold">{t.name[0]}</div>
                <div>
                  <div className="font-semibold text-sm">{t.name}</div>
                  <div className="text-surface-500 text-xs">{t.role} · {t.company}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="py-24 px-6">
      <div className="max-w-4xl mx-auto text-center">
        <motion.div {...fadeUp} className="glass rounded-3xl p-12 glow-box">
          <h2 className="text-4xl font-bold mb-4">Ready to Transform Your Engineering Workflow?</h2>
          <p className="text-surface-400 text-lg mb-8 max-w-2xl mx-auto">Join thousands of engineers using AI Copilot to design faster, validate smarter, and build better.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/register" className="bg-primary-600 hover:bg-primary-500 px-8 py-4 rounded-xl font-semibold text-lg transition-all glow-box flex items-center gap-2">
              Start Free <FiArrowRight />
            </Link>
            <a href="#features" className="glass glass-hover px-8 py-4 rounded-xl font-semibold text-lg transition-all">Learn More</a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-surface-800 py-12 px-6">
      <div className="max-w-6xl mx-auto grid md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 text-xl font-bold mb-4">
            <span className="text-primary-400">◆</span>
            <span className="gradient-text">AI Copilot</span>
          </div>
          <p className="text-surface-500 text-sm">Engineering design, reimagined with AI.</p>
        </div>
        {[
          { title: 'Product', links: ['Features', 'Pricing', 'API', 'Changelog'] },
          { title: 'Company', links: ['About', 'Blog', 'Careers', 'Contact'] },
          { title: 'Legal', links: ['Privacy', 'Terms', 'Security', 'Cookies'] },
        ].map((col) => (
          <div key={col.title}>
            <h4 className="font-semibold mb-4">{col.title}</h4>
            <ul className="space-y-2">
              {col.links.map((link) => (
                <li key={link}><a href="#" className="text-surface-500 hover:text-white text-sm transition-colors">{link}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="max-w-6xl mx-auto mt-8 pt-8 border-t border-surface-800 text-center text-surface-500 text-sm">
        © 2026 AI Copilot for Engineers. All rights reserved.
      </div>
    </footer>
  );
}

export default function Landing() {
  return (
    <>
      <Navbar />
      <Hero />
      <Demo />
      <Features />
      <Pricing />
      <Testimonials />
      <CTA />
      <Footer />
    </>
  );
}
