import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { submitClinicalLead, submitGeneralInquiry } from '../services/api';
import {
  ShieldCheck,
  Zap,
  TrendingDown,
  Clock,
  ChevronDown,
  Sparkles,
  Calculator,
  Sliders,
  Check,
  Eye,
  Phone,
  Mail,
  ExternalLink,
  Menu,
  X,
  Sun,
  Layers,
  User,
  Building,
  MapPin,
  Copy,
  CheckCircle2,
  Bot,
  BrainCircuit,
  HardDrive
} from 'lucide-react';
import { UnivLabsMark, UnivLabsBrand } from '../components/UnivLabsMark';

export const UnivLabsLogo: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <UnivLabsMark className={className} />
);

export interface ClinicalLead {
  id: string;
  name: string;
  title: string;
  hospitalName: string;
  cityState: string;
  email: string;
  phone: string;
  system: string;
  monthlyVolume: string;
  speciality: string;
  urgency: string;
  notes?: string;
  status: 'PENDING_REVIEW' | 'CONTACTED' | 'EVALUATION_APPROVED' | 'DEMO_DISPATCHED' | 'CONVERTED';
  createdAt: string;
}

export interface GeneralInquiry {
  id: string;
  category: 'HOSPITAL_ONBOARDING' | 'DISTRIBUTOR_PARTNERSHIP' | 'TECHNICAL_SUPPORT' | 'GENERAL_COMMERCIAL';
  name: string;
  organization: string;
  designation?: string;
  email: string;
  phone: string;
  cityState?: string;
  message: string;
  status: 'RECEIVED';
  createdAt: string;
}

interface FreedomSystemConfig {
  id: 'spectra' | 'lumina' | 'surgistart';
  name: string;
  badge: string;
  tagline: string;
  termYears: number;
  privilegeRetainerInr: number;
  rates: number[];
  addlRate: number;
  monthlyThresholdMins: number;
  optics: string;
  illumination: string;
  features: string[];
  recommendedFor: string;
}

const FREEDOM_SYSTEMS: Record<'spectra' | 'lumina' | 'surgistart', FreedomSystemConfig> = {
  spectra: {
    id: 'spectra',
    name: 'Spectra ICG 4K',
    badge: 'ADVANCED ONCOLOGY & PERFUSION',
    tagline: 'Dual NIR 805nm excitation laser + 4K UHD dual-prism sensor for real-time indocyanine green perfusion angiography.',
    termYears: 5,
    privilegeRetainerInr: 449000,
    rates: [64.0, 57.6, 51.84, 46.66, 41.99],
    addlRate: 15.0,
    monthlyThresholdMins: 1800,
    optics: 'Dual 4K UHD (3840×2160 @ 60 FPS) Dual-Prism Optical Splitter',
    illumination: 'Solid LED White Light + Synchronous 805nm NIR Diode Combiner (120mW)',
    features: [
      'Dual NIR 805nm laser + 4K UHD sensor for deep biliary and vascular perfusion',
      'Year 1: ₹64/min decreasing to Year 5: ₹41.99/min; ₹15/min above 1,800 min a month',
      'Maintenance included in the per-minute rate',
      'Dual-band simultaneous overlay with pseudo-color heatmap and live SNR telemetry'
    ],
    recommendedFor: 'Hepato-Pancreato-Biliary (HPB), Surgical Oncology, Colorectal & Vascular'
  },
  lumina: {
    id: 'lumina',
    name: 'Lumina 4K UHD',
    badge: 'GENERAL & ADVANCED LAPAROSCOPY',
    tagline: 'Ultra-HD sensor with sub-millisecond auto-iris and solid-state daylight illumination.',
    termYears: 5,
    privilegeRetainerInr: 349000,
    rates: [53.0, 47.0, 39.0, 35.0, 31.5],
    addlRate: 10.0,
    monthlyThresholdMins: 1800,
    optics: 'Native 4K UHD (3840×2160 @ 60 FPS), BT.2020 gamut',
    illumination: 'Solid-State Hybrid LED (3,500 Lumens · 5,700K Daylight · 98.4 CRI)',
    features: [
      'Sub-millisecond auto-iris prevents optical flare during cavity suction and wash',
      'Year 1: ₹53/min decreasing to Year 5: ₹31.50/min; ₹10/min above 1,800 min a month',
      'Maintenance included in the per-minute rate',
      '60-month postpaid billing cycle with zero upfront capital outlay'
    ],
    recommendedFor: 'General Laparoscopic GI, Gynaecology, Urology, Bariatric & Thoracic'
  },
  surgistart: {
    id: 'surgistart',
    name: 'SurgiStart Full HD',
    badge: 'DAY SURGERY & EMERGING CENTERS',
    tagline: 'Full HD entry laparoscopy suite delivering surgical grade visualization for emerging surgical centers.',
    termYears: 3,
    privilegeRetainerInr: 249000,
    rates: [34.0, 30.0, 26.0],
    addlRate: 8.0,
    monthlyThresholdMins: 1800,
    optics: 'Full HD 1080p (1920×1080 @ 60 FPS) High-Sensitivity CMOS Sensor',
    illumination: 'High-Lumen Medical LED Engine (2,800 Lumens · 5,500K)',
    features: [
      'Plug-and-play compact all-in-one mobile cart for rapid theater turnover',
      '3-Year Plan with privilege retainer ₹2.49 Lac and flat ₹28/min 3-year operational average',
      'Automated digital session logging and monthly GST tax compliance invoicing',
      'Zero maintenance fees, zero capex loans, with full hot-swap replacement SLA'
    ],
    recommendedFor: 'Day Surgery Clinics, Secondary Care Hospitals, Ambulatory Surgical Centers'
  }
};

const EIGHT_STEPS = [
  {
    step: '01',
    title: 'Choose Your System & Estimate Cost',
    description: 'Compare the three systems and use the cost calculator to model your monthly cases, procedure length and total cost over the plan.',
    badge: 'SELECTION & ROI'
  },
  {
    step: '02',
    title: 'Register for ₹999',
    description: 'Register your hospital or day-surgery clinic on the UnivLabs portal. This creates your verified institutional profile and audit ledger.',
    badge: 'PORTAL ONBOARDING'
  },
  {
    step: '03',
    title: 'Verify Your Team',
    description: 'Instant multi-channel identity verification via Email OTP & Mobile SMS OTP for Chief Surgeon, Hospital Director, and Bio-Medical Engineering heads.',
    badge: 'MULTI-FACTOR AUTH'
  },
  {
    step: '04',
    title: 'Technical Site Evaluation',
    description: 'UnivLabs clinical engineering specialists review OT theater dimensions, gas/power compatibility, and optical scope inventory within 48 hours.',
    badge: 'TECHNICAL CLEARANCE'
  },
  {
    step: '05',
    title: '5-Day Clinical Demo (₹10,000)',
    description: 'A complete tower in your OT for 5 consecutive operating days, with an on-site Clinical Application Specialist. Operate on real cases. The fee is credited in full against the retainer if you go ahead.',
    badge: 'IN-VIVO EVALUATION'
  },
  {
    step: '06',
    title: 'Pay the Privilege Retainer',
    description: 'Satisfied with the demo? Pay the one-time Privilege Retainer shown on your system’s card to secure it. No equipment purchase and no loan.',
    badge: 'SYSTEM ALLOCATION'
  },
  {
    step: 'Optional',
    title: 'Express Delivery',
    description: 'Standard air delivery (10–12 weeks) is fully included. Expedited air delivery is available: 3–4 weeks priority dispatch (₹50,000) or 6–8 weeks (₹30,000).',
    badge: 'ADD-ON'
  },
  {
    step: '07',
    title: 'Operate & Pay Per Minute',
    description: 'Start scheduled surgeries. You pay only for the minutes the tower runs during procedures, billed monthly. Hardware upgrades are included every 36–60 months.',
    badge: 'LIVE SURGERY'
  }
];

// Scale under a range input: min and max at the ends, and a "default" tick placed where
// the thumb actually sits for that value (the 16px thumb's centre runs from 8px to width-8px).
const SliderScale: React.FC<{
  min: number;
  max: number;
  defaultValue: number;
  minLabel: string;
  maxLabel: string;
}> = ({ min, max, defaultValue, minLabel, maxLabel }) => {
  const left = `calc(8px + (100% - 16px) * ${(defaultValue - min) / (max - min)})`;
  return (
    <div className="relative h-6 mt-1 text-xs leading-none text-zinc-400 font-mono">
      <span className="absolute left-0 bottom-0 whitespace-nowrap">{minLabel}</span>
      <span className="absolute right-0 bottom-0 whitespace-nowrap">{maxLabel}</span>
      <span aria-hidden="true" className="absolute top-0 w-px h-2 bg-zinc-500 -translate-x-1/2" style={{ left }} />
      <span className="hidden sm:block absolute bottom-0 -translate-x-1/2 whitespace-nowrap" style={{ left }}>
        default
      </span>
    </div>
  );
};

const LandingPage: React.FC = () => {
  const isLoggedIn = Boolean(localStorage.getItem('portal_token'));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Global Currency switcher state
  const [currency] = useState<'INR' | 'USD'>('INR');
  const USD_RATE = 84.0;

  // Reach Us & Book Demo Drawers State
  const [isReachDrawerOpen, setIsReachDrawerOpen] = useState(false);
  useEffect(() => {
    if (!isReachDrawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsReachDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isReachDrawerOpen]);
  const [isDemoDrawerOpen, setIsDemoDrawerOpen] = useState(false);
  
  // Confirmations
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [submittedLead, setSubmittedLead] = useState<ClinicalLead | null>(null);
  const [isReachConfirmModalOpen, setIsReachConfirmModalOpen] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] = useState<GeneralInquiry | null>(null);
  
  const [copiedCode, setCopiedCode] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [inquiryError, setInquiryError] = useState<string | null>(null);

  // 5-Day Clinical Demo Form State
  const [leadForm, setLeadForm] = useState({
    name: '',
    title: '',
    hospitalName: '',
    cityState: '',
    email: '',
    phone: '',
    system: 'Spectra ICG 4K',
    monthlyVolume: '15 - 30 cases/month',
    speciality: 'Laparoscopic GI / General',
    urgency: 'Immediate (Next 7-10 Days)',
    notes: ''
  });

  // Reach Us / Commercial Inquiry Form State
  const [inquiryForm, setInquiryForm] = useState({
    category: 'HOSPITAL_ONBOARDING' as 'HOSPITAL_ONBOARDING' | 'DISTRIBUTOR_PARTNERSHIP' | 'TECHNICAL_SUPPORT' | 'GENERAL_COMMERCIAL',
    name: '',
    organization: '',
    designation: '',
    email: '',
    phone: '',
    cityState: '',
    message: ''
  });

  // ROI Calculator & Economics State
  const [selectedSystemKey, setSelectedSystemKey] = useState<'spectra' | 'lumina' | 'surgistart'>('spectra');
  const [surgeriesPerMonth, setSurgeriesPerMonth] = useState<number>(20);
  const [avgDurationMins, setAvgDurationMins] = useState<number>(60);
  const [competitorCapex, setCompetitorCapex] = useState<number>(6000000);
  const [competitorAmc, setCompetitorAmc] = useState<number>(699000);
  const [capitalRate, setCapitalRate] = useState<number>(12);

  const selectedSystem = FREEDOM_SYSTEMS[selectedSystemKey];

  // Optical Engine Visualizer state
  const [opticalMode, setOpticalMode] = useState<'white-light' | 'nir-icg'>('white-light');
  const [icgIntensity, setIcgIntensity] = useState<number>(85);
  const [colorPalette, setColorPalette] = useState<'emerald' | 'cyan' | 'spectral'>('emerald');
  const [showReticle, setShowReticle] = useState<boolean>(true);
  const [isFrozen, setIsFrozen] = useState<boolean>(false);

  // Currency formatters
  const formatRate = (rateInInr: number) => {
    if (currency === 'USD') {
      return `$${(rateInInr / USD_RATE).toFixed(2)}`;
    }
    return `₹${rateInInr.toFixed(2)}`;
  };

  const formatCurrency = (amountInInr: number) => {
    if (currency === 'USD') {
      const usd = amountInInr / USD_RATE;
      if (usd >= 1_000_000) {
        return `$${(usd / 1_000_000).toFixed(2)}M`;
      }
      if (usd >= 1_000) {
        return `$${Math.round(usd / 1_000)}k`;
      }
      return `$${Math.round(usd)}`;
    }
    if (amountInInr >= 10000000) {
      return `₹${(amountInInr / 10000000).toFixed(2)} Cr`;
    }
    return `₹${(amountInInr / 100000).toFixed(2)} Lakhs`;
  };

  const formatRawCurrency = (amountInInr: number) => {
    if (currency === 'USD') {
      const usd = Math.round(amountInInr / USD_RATE);
      return `$${new Intl.NumberFormat('en-US').format(usd)}`;
    }
    return `₹${new Intl.NumberFormat('en-IN').format(Math.round(amountInInr))}`;
  };

  // Reactive Economics Engine
  const economics = useMemo(() => {
    const monthlyMinutes = surgeriesPerMonth * avgDurationMins;
    const annualMinutes = monthlyMinutes * 12;



    const termYears = selectedSystem.termYears;

    // Server tiered Freedom Plan: the year's rate up to 1,800 min a month, the lower overage rate beyond it.
    const baseMinutes = Math.min(monthlyMinutes, selectedSystem.monthlyThresholdMins);
    const extraMinutes = Math.max(0, monthlyMinutes - selectedSystem.monthlyThresholdMins);
    const yearlyData = selectedSystem.rates.map((rate, idx) => {
      const monthlyUsageCost = baseMinutes * rate + extraMinutes * selectedSystem.addlRate;
      return {
        year: idx + 1,
        rate,
        addlRate: selectedSystem.addlRate,
        annualUsageCost: monthlyUsageCost * 12,
        monthlyUsageCost
      };
    });

    const totalUsageCostTerm = yearlyData.reduce((acc, y) => acc + y.annualUsageCost, 0);
    const totalFreedomCost = totalUsageCostTerm + selectedSystem.privilegeRetainerInr;

    // Competitor: capital cost compounded at the hospital's financing rate, plus AMC every year.
    const competitorFinancedCapex = Math.round(competitorCapex * Math.pow(1 + capitalRate / 100, termYears));
    const competitorTotalAmc = competitorAmc * termYears;
    const competitorTotalCost = competitorFinancedCapex + competitorTotalAmc;
    const customerAdvantageSavings = Math.max(0, competitorTotalCost - totalFreedomCost);
    const capexSharePercent = Math.round((competitorFinancedCapex / competitorTotalCost) * 100);

    const savingsPercent = Math.round((customerAdvantageSavings / competitorTotalCost) * 100);
    const avgMinuteCost = totalFreedomCost / (annualMinutes * termYears);

    return {
      monthlyMinutes,
      annualMinutes,
      termYears,
      yearlyData,
      totalUsageCostTerm,
      totalFreedomCost,
      competitorFinancedCapex,
      competitorTotalAmc,
      competitorTotalCost,
      customerAdvantageSavings,
      savingsPercent,
      capexSharePercent,
      avgMinuteCost
    };
  }, [selectedSystemKey, surgeriesPerMonth, avgDurationMins, competitorCapex, competitorAmc, capitalRate, selectedSystem]);

  // Phones: once the hero button has scrolled away, keep the main action within reach.
  const [showStickyCta, setShowStickyCta] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowStickyCta(window.scrollY > 640);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const elem = document.getElementById(id);
    setIsReachDrawerOpen(false);
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
      setMobileMenuOpen(false);
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.name || !leadForm.hospitalName || !leadForm.email || !leadForm.phone) {
      setFormError('Please fill in all mandatory fields.');
      return;
    }

    const now = new Date();
    const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    let referenceId = `UL-DEMO-${yearMonth}-${randomSuffix}`;

    try {
      const resp = await submitClinicalLead({
        hospital_name: leadForm.hospitalName,
        city_state: leadForm.cityState,
        requester_name: leadForm.name,
        requester_role: leadForm.title || 'Clinician / Surgeon',
        email: leadForm.email,
        phone: leadForm.phone,
        system: leadForm.system,
        monthly_surgeries: leadForm.monthlyVolume,
        speciality: leadForm.speciality,
        urgency: leadForm.urgency,
        notes: leadForm.notes,
      });
      if (resp?.id || resp?.tracking_id) {
        referenceId = resp.id || resp.tracking_id;
      }
    } catch (apiErr: any) {
      setFormError(apiErr?.response?.data?.message || 'Unable to submit demo request. Please try again.');
      return;
    }

    const newLead: ClinicalLead = {
      id: referenceId,
      name: leadForm.name,
      title: leadForm.title || 'Clinician / Surgeon',
      hospitalName: leadForm.hospitalName,
      cityState: leadForm.cityState,
      email: leadForm.email,
      phone: leadForm.phone,
      system: leadForm.system,
      monthlyVolume: leadForm.monthlyVolume,
      speciality: leadForm.speciality,
      urgency: leadForm.urgency,
      notes: leadForm.notes,
      status: 'PENDING_REVIEW',
      createdAt: new Date().toISOString()
    };

    setSubmittedLead(newLead);
    setIsConfirmModalOpen(true);
    setIsDemoDrawerOpen(false);
    setLeadForm({
      name: '',
      title: '',
      hospitalName: '',
      cityState: '',
      email: '',
      phone: '',
      system: 'Spectra ICG 4K',
      monthlyVolume: '15 - 30 cases/month',
      speciality: 'Laparoscopic GI / General',
      urgency: 'Immediate (Next 7-10 Days)',
      notes: ''
    });
    setFormError(null);
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryForm.name || !inquiryForm.organization || !inquiryForm.email || !inquiryForm.phone || !inquiryForm.message) {
      setInquiryError('Please complete all mandatory inquiry fields.');
      return;
    }

    const now = new Date();
    const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    let referenceId = `UL-INQ-${yearMonth}-${randomSuffix}`;

    try {
      const resp = await submitGeneralInquiry({
        category: inquiryForm.category,
        name: inquiryForm.name,
        email: inquiryForm.email,
        phone: inquiryForm.phone,
        institution: inquiryForm.organization,
        message: inquiryForm.message,
      });
      if (resp?.id || resp?.tracking_id) {
        referenceId = resp.id || resp.tracking_id;
      }
    } catch (apiErr: any) {
      setInquiryError(apiErr?.response?.data?.message || 'Unable to submit inquiry. Please try again.');
      return;
    }

    const newInquiry: GeneralInquiry = {
      id: referenceId,
      category: inquiryForm.category,
      name: inquiryForm.name,
      organization: inquiryForm.organization,
      designation: inquiryForm.designation,
      email: inquiryForm.email,
      phone: inquiryForm.phone,
      cityState: inquiryForm.cityState,
      message: inquiryForm.message,
      status: 'RECEIVED',
      createdAt: new Date().toISOString()
    };

    setSubmittedInquiry(newInquiry);
    setIsReachConfirmModalOpen(true);
    setIsReachDrawerOpen(false);
    setInquiryForm({
      category: 'HOSPITAL_ONBOARDING',
      name: '',
      organization: '',
      designation: '',
      email: '',
      phone: '',
      cityState: '',
      message: ''
    });
    setInquiryError(null);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30 selection:text-emerald-200 relative overflow-x-hidden">
      {/* Ambient background halos (zero blur pass) */}
      <div className="fixed top-[-10%] left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-[radial-gradient(ellipse_at_top,rgba(21,101,192,0.08),transparent_70%)] rounded-full pointer-events-none -z-10" />
      <div className="fixed bottom-[-15%] right-[-10%] w-[600px] h-[600px] bg-[radial-gradient(circle,rgba(21,101,192,0.06),transparent_70%)] rounded-full pointer-events-none -z-10" />
      <div className="fixed top-[45%] left-[-15%] w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(21,101,192,0.05),transparent_70%)] rounded-full pointer-events-none -z-10" />

      {/* 1. Site header — univlabs.in style: white bar, brand left, uppercase blue links right */}
      <header className="sticky top-0 z-40 bg-[#ffffff] border-b border-[#dbe7f5] shadow-[0_2px_8px_rgba(23,107,186,0.06)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[64px] lg:h-[72px] flex items-center justify-between gap-6">
          <Link to="/" aria-label="UnivLabs home" onClick={() => setIsReachDrawerOpen(false)} className="flex items-center shrink-0 h-[34px]">
            <UnivLabsBrand markClassName="w-7 h-7" gapClassName="gap-[13px]" textClassName="text-[24px] tracking-[0.01em]" />
          </Link>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center h-[45px] gap-6 text-[15px] font-medium uppercase tracking-[0.01em] text-[#176bba]">
            {[
              { id: 'surgical-vision', label: 'Systems' },
              { id: 'calculator', label: 'Pricing' },
              { id: 'eight-step-path', label: 'How it works' },
              { id: 'specs', label: 'Specs' },
            ].map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => scrollToSection(id)}
                className="uppercase hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                {label}
              </button>
            ))}

            {/* Highlighted pill, like the active "PAY PER MINUTE" item on univlabs.in */}
            <button
              type="button"
              onClick={() => setIsReachDrawerOpen((open) => !open)}
              aria-expanded={isReachDrawerOpen}
              className="uppercase h-[45px] px-[18px] inline-flex items-center rounded-full border border-[#176bba] bg-[#f3f8fd] hover:bg-[#e6f0fa] transition-colors cursor-pointer"
            >
              Contact
            </button>

            {isLoggedIn ? (
              <Link to="/dashboard" className="uppercase hover:underline underline-offset-4">
                Dashboard ↗
              </Link>
            ) : (
              <Link to="/login" className="uppercase hover:underline underline-offset-4">
                Login
              </Link>
            )}
          </nav>

          {/* Mobile menu trigger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-[#176bba] cursor-pointer"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#dbe7f5] bg-[#ffffff] px-4 sm:px-8 py-4 space-y-1 text-[#176bba]">
            {[
              { id: 'surgical-vision', label: 'Systems' },
              { id: 'calculator', label: 'Pricing' },
              { id: 'eight-step-path', label: 'How it works' },
              { id: 'specs', label: 'Specs' },
            ].map(({ id, label }) => (
              <button
                key={id}
                onClick={() => scrollToSection(id)}
                className="block w-full text-left py-2.5 text-sm font-medium uppercase tracking-[0.02em] border-b border-[#eef5fc]"
              >
                {label}
              </button>
            ))}

            <div className="pt-3 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsReachDrawerOpen(true);
                }}
                className="w-full py-2.5 px-4 rounded-full border border-[#176bba] bg-[#eef5fc] text-sm font-medium uppercase cursor-pointer"
              >
                Contact
              </button>
              <Link
                to={isLoggedIn ? '/dashboard' : '/login'}
                className="w-full text-center py-2.5 text-sm font-medium uppercase"
              >
                {isLoggedIn ? 'Go to Dashboard' : 'Login'}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Cockpit & Value Proposition */}
      <section className="relative pt-14 pb-16 md:pt-20 md:pb-20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          {/* Kicker */}
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-zinc-900/90 border border-emerald-500/30 text-emerald-400 text-xs font-semibold tracking-[0.16em] uppercase mb-8">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span className="whitespace-nowrap">UNIVLABS PAY PER MINUTE</span>
            <span className="hidden sm:block w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="hidden sm:inline whitespace-nowrap text-zinc-300 font-normal">Next-Gen Surgical Vision</span>
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight max-w-5xl mx-auto leading-[1.1]">
            USE THE SYSTEM{' '}
            <span className="inline-block text-balance text-emerald-400">PAY AS YOU OPERATE</span>
          </h1>

          {/* Subhead */}
          <p className="mt-6 text-lg sm:text-xl text-zinc-300 max-w-3xl mx-auto leading-relaxed font-normal text-pretty">
            Choose your surgical-vision system, understand the economics and register without a capital-equipment purchase.
          </p>

          {/* Dual Primary Actions */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-5">
            {/* Primary Action 1 */}
            <button
              type="button"
              onClick={() => setIsDemoDrawerOpen(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl font-bold text-sm sm:text-base text-black bg-emerald-400 hover:bg-emerald-300 shadow-sm transition-all transform hover:-translate-y-0.5 cursor-pointer"
            >
              <span>Book 5-Day Clinical Demo</span>
            </button>

            {/* Teaser: Understand My Cost */}
            <button
              type="button"
              onClick={() => scrollToSection('calculator')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold text-sm text-zinc-300 hover:text-white hover:bg-zinc-900/60 border border-transparent hover:border-zinc-700/60 transition-colors cursor-pointer"
            >
              <Calculator className="w-4 h-4 text-emerald-400" />
              <span>Understand My Cost</span>
            </button>
          </div>

          {/* Trust Badges */}
          <div className="mt-12 pt-8 border-t border-zinc-800/80 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto text-left">
            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/70">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white tracking-wide uppercase">Regulatory Grade Architecture</h4>
                <p className="text-xs text-zinc-400 mt-0.5">FDA 21 CFR 820 / Part 11 Compliant</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/70">
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex-shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white tracking-wide uppercase">Zero Intra-Op Lockout</h4>
                <p className="text-xs text-zinc-400 mt-0.5">16-Hour Fail-Safe Offline Grace</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/70">
              <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex-shrink-0">
                <TrendingDown className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white tracking-wide uppercase">Balance Sheet Friendly</h4>
                <p className="text-xs text-zinc-400 mt-0.5">Zero Capex · 100% Tax-Deductible OpEx</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. The 3 Freedom Systems Showcase */}
      <section id="surgical-vision" className="scroll-mt-16 lg:scroll-mt-[72px] py-12 md:py-16 relative border-t border-zinc-800/80 bg-zinc-950/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto mb-8 md:mb-10">
            <span className="text-xs font-semibold tracking-[0.16em] text-emerald-400 uppercase">
              SYSTEMS &amp; PRICING
            </span>
            <h2 className="text-balance text-3xl sm:text-4xl font-black text-white tracking-tight mt-2">
              Three Systems, One Pay-Per-Minute Plan
            </h2>
            <p className="mt-4 text-pretty text-zinc-400 text-base sm:text-lg">
              Pick the tower that fits your theatre. Pay a one-time retainer, then only for the minutes you operate.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {/* Card 1: Spectra ICG 4K */}
            <div id="system-spectra" className="scroll-mt-20 lg:scroll-mt-24 rounded-3xl p-5 sm:p-8 bg-zinc-900/80 border border-zinc-800/80 relative flex flex-col justify-between hover:border-cyan-500/50 transition-all shadow-xl group">
              <div className="absolute top-0 right-0 w-44 h-44 bg-cyan-500/10 rounded-full pointer-events-none transition-all" />

              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                    <Sparkles className="w-3.5 h-3.5" /> 5-YEAR PLAN
                  </span>
                  <span className="text-xs font-mono text-zinc-400">MODEL UL-4K-SPEC</span>
                </div>

                <h3 className="text-2xl font-bold text-white tracking-tight">
                  Spectra ICG 4K
                </h3>
                <p className="text-zinc-400 text-xs mt-1.5 leading-relaxed">
                  Dual NIR 805nm laser + 4K UHD dual-prism sensor for real-time indocyanine green perfusion angiography.
                </p>

                {/* Retainer & Rates Strip */}
                <div className="mt-6 p-4 rounded-2xl bg-black/40 border border-zinc-800">
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="text-zinc-400">Privilege Retainer</span>
                    <span className="text-white font-mono font-bold">{formatCurrency(449000)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-zinc-400 whitespace-nowrap">Per minute (Y1 → Y5)</span>
                    <span className="text-white font-mono font-bold whitespace-nowrap">{formatRate(64)} → {formatRate(41.99)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs mt-3">
                    <span className="text-zinc-400 whitespace-nowrap">Above 1,800 min/mo</span>
                    <span className="text-white font-mono font-bold whitespace-nowrap">{formatRate(15)}/min</span>
                  </div>
                </div>

                {/* Specs */}
                <ul className="mt-5 space-y-2.5 text-xs text-zinc-300">
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-cyan-400 mt-0.5 flex-shrink-0" />
                    <span><strong>Optics:</strong> Dual 4K UHD sensor with optical prism block.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-cyan-400 mt-0.5 flex-shrink-0" />
                    <span><strong>Laser:</strong> 805nm NIR dual-diode (120mW, Class 3B interlock).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-cyan-400 mt-0.5 flex-shrink-0" />
                    <span><strong>Modes:</strong> Real-time ICG perfusion &amp; false-color biliary heatmap.</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-5 border-t border-zinc-800 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSystemKey('spectra');
                    scrollToSection('calculator');
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-center transition-colors cursor-pointer"
                >
                  Configure
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLeadForm((prev) => ({ ...prev, system: 'Spectra ICG 4K' }));
                    setIsReachDrawerOpen(true);
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-black bg-cyan-400 hover:bg-cyan-300 text-center transition-colors shadow-md cursor-pointer"
                >
                  Book Demo
                </button>
              </div>
            </div>

            {/* Card 2: Lumina 4K UHD */}
            <div id="system-lumina" className="scroll-mt-20 lg:scroll-mt-24 rounded-3xl p-5 sm:p-8 bg-zinc-900/80 border-2 border-emerald-500/50 relative flex flex-col justify-between hover:border-emerald-400 transition-all shadow-sm group">
              <div className="absolute top-0 right-0 w-44 h-44 bg-emerald-500/15 rounded-full pointer-events-none group-hover:bg-emerald-500/25 transition-all" />

              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <Eye className="w-3.5 h-3.5" /> 5-YEAR PLAN · POPULAR
                  </span>
                  <span className="text-xs font-mono text-zinc-400">MODEL UL-4K-LUM</span>
                </div>

                <h3 className="text-2xl font-bold text-white tracking-tight">
                  Lumina 4K UHD
                </h3>
                <p className="text-zinc-400 text-xs mt-1.5 leading-relaxed">
                  Ultra-HD 4K sensor with solid-state daylight illumination for general and advanced laparoscopy.
                </p>

                {/* Retainer & Rates Strip */}
                <div className="mt-6 p-4 rounded-2xl bg-black/40 border border-zinc-800">
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="text-zinc-400">Privilege Retainer</span>
                    <span className="text-white font-mono font-bold">{formatCurrency(349000)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-zinc-400 whitespace-nowrap">Per minute (Y1 → Y5)</span>
                    <span className="text-white font-mono font-bold whitespace-nowrap">{formatRate(53)} → {formatRate(31.5)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs mt-3">
                    <span className="text-zinc-400 whitespace-nowrap">Above 1,800 min/mo</span>
                    <span className="text-white font-mono font-bold whitespace-nowrap">{formatRate(10)}/min</span>
                  </div>
                </div>

                {/* Specs */}
                <ul className="mt-5 space-y-2.5 text-xs text-zinc-300">
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <span><strong>Optics:</strong> Native 3840×2160 UHD @ 60 FPS, BT.2020 gamut.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <span><strong>Light Engine:</strong> Solid-State Hybrid 3,500 lm (5,700K CRI 98.4).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <span><strong>Exposure:</strong> Sub-millisecond auto-iris anti-glare balancing.</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-5 border-t border-zinc-800 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSystemKey('lumina');
                    scrollToSection('calculator');
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-center transition-colors cursor-pointer"
                >
                  Configure
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLeadForm((prev) => ({ ...prev, system: 'Lumina 4K UHD' }));
                    setIsReachDrawerOpen(true);
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-black bg-emerald-400 hover:bg-emerald-300 text-center transition-colors shadow-md cursor-pointer"
                >
                  Book Demo
                </button>
              </div>
            </div>

            {/* Card 3: SurgiStart Full HD */}
            <div id="system-surgistart" className="scroll-mt-20 lg:scroll-mt-24 rounded-3xl p-5 sm:p-8 bg-zinc-900/80 border border-zinc-800/80 relative flex flex-col justify-between hover:border-amber-500/50 transition-all shadow-xl group">
              <div className="absolute top-0 right-0 w-44 h-44 bg-amber-500/10 rounded-full pointer-events-none transition-all" />

              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    <Layers className="w-3.5 h-3.5" /> 3-YEAR PLAN
                  </span>
                  <span className="text-xs font-mono text-zinc-400">MODEL UL-FHD-START</span>
                </div>

                <h3 className="text-2xl font-bold text-white tracking-tight">
                  SurgiStart
                </h3>
                <p className="text-zinc-400 text-xs mt-1.5 leading-relaxed">
                  Full HD entry laparoscopy suite for emerging surgical centers and day-care surgical units.
                </p>

                {/* Retainer & Rates Strip */}
                <div className="mt-6 p-4 rounded-2xl bg-black/40 border border-zinc-800">
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="text-zinc-400">Privilege Retainer</span>
                    <span className="text-white font-mono font-bold">{formatCurrency(249000)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-zinc-400 whitespace-nowrap">Per minute (Y1 → Y3)</span>
                    <span className="text-white font-mono font-bold whitespace-nowrap">{formatRate(34)} → {formatRate(26)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs mt-3">
                    <span className="text-zinc-400 whitespace-nowrap">Above 1,800 min/mo</span>
                    <span className="text-white font-mono font-bold whitespace-nowrap">{formatRate(8)}/min</span>
                  </div>
                </div>

                {/* Specs */}
                <ul className="mt-5 space-y-2.5 text-xs text-zinc-300">
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                    <span><strong>Optics:</strong> Full HD 1080p @ 60 FPS high-sensitivity sensor.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                    <span><strong>Mobility:</strong> Compact all-in-one surgical cart for rapid theater turns.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                    <span><strong>Records:</strong> Automatic session logging and monthly GST-compliant invoicing.</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 pt-5 border-t border-zinc-800 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSystemKey('surgistart');
                    scrollToSection('calculator');
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-center transition-colors cursor-pointer"
                >
                  Configure
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLeadForm((prev) => ({ ...prev, system: 'SurgiStart' }));
                    setIsReachDrawerOpen(true);
                  }}
                  className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-black bg-amber-400 hover:bg-amber-300 text-center transition-colors shadow-md cursor-pointer"
                >
                  Book Demo
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Interactive Economics Engine & ₹97L Comparison */}
      <section id="calculator" className="scroll-mt-16 lg:scroll-mt-[72px] py-12 md:py-16 relative border-t border-zinc-800/80">
        <div id="economics" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto mb-8 md:mb-10">
            <span className="text-xs font-semibold tracking-[0.16em] text-emerald-400 uppercase">
              COST CALCULATOR
            </span>
            <h2 className="text-balance text-3xl sm:text-4xl font-black text-white tracking-tight mt-2">
              What Will It Cost You?
            </h2>
            <p className="mt-4 text-pretty text-zinc-400 text-base sm:text-lg">
              Enter your theatre's monthly cases and compare the total cost with buying an imported system outright.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Inputs Panel */}
            <div className="lg:col-span-6 p-6 sm:p-8 rounded-3xl bg-zinc-900/80 border border-zinc-800/80 shadow-2xl flex flex-col justify-between gap-7">
              {/* System Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">
                  Select Surgical Vision System
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedSystemKey('spectra')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      selectedSystemKey === 'spectra'
                        ? 'bg-cyan-500/15 border-cyan-500/60 shadow-sm'
                        : 'bg-zinc-800/40 border-zinc-700/60 hover:border-zinc-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-white text-sm whitespace-nowrap">Spectra ICG</span>
                      <span className="flex-shrink-0 mt-1.5 w-2 h-2 rounded-full bg-cyan-400" />
                    </div>
                    <span className="text-[11px] text-zinc-400 mt-1 block whitespace-nowrap">5-year plan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedSystemKey('lumina')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      selectedSystemKey === 'lumina'
                        ? 'bg-emerald-500/15 border-emerald-500/60 shadow-sm'
                        : 'bg-zinc-800/40 border-zinc-700/60 hover:border-zinc-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-white text-sm whitespace-nowrap">Lumina 4K</span>
                      <span className="flex-shrink-0 mt-1.5 w-2 h-2 rounded-full bg-emerald-400" />
                    </div>
                    <span className="text-[11px] text-zinc-400 mt-1 block whitespace-nowrap">5-year plan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedSystemKey('surgistart')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      selectedSystemKey === 'surgistart'
                        ? 'bg-amber-500/15 border-amber-500/60 shadow-sm'
                        : 'bg-zinc-800/40 border-zinc-700/60 hover:border-zinc-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-white text-sm whitespace-nowrap">SurgiStart</span>
                      <span className="flex-shrink-0 mt-1.5 w-2 h-2 rounded-full bg-amber-400" />
                    </div>
                    <span className="text-[11px] text-zinc-400 mt-1 block whitespace-nowrap">3-year plan</span>
                  </button>
                </div>
              </div>

              {/* Slider 1: Surgeries Per Month */}
              <div>
                <div className="flex flex-wrap justify-between items-baseline gap-x-3 gap-y-1 mb-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Monthly Surgical Cases
                  </label>
                  <span className="ml-auto whitespace-nowrap font-mono text-base sm:text-lg font-bold text-emerald-400">
                    {surgeriesPerMonth} <span className="text-xs text-zinc-400 font-normal">cases/mo</span>
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  step="1"
                  value={surgeriesPerMonth}
                  onChange={(e) => setSurgeriesPerMonth(Number(e.target.value))}
                  className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />
                <SliderScale min={5} max={100} defaultValue={20} minLabel="5 cases" maxLabel="100 cases" />
              </div>

              {/* Slider 2: Average Duration */}
              <div>
                <div className="flex flex-wrap justify-between items-baseline gap-x-3 gap-y-1 mb-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Average Duration per Surgery
                  </label>
                  <span className="ml-auto whitespace-nowrap font-mono text-base sm:text-lg font-bold text-cyan-400">
                    {avgDurationMins} <span className="text-xs text-zinc-400 font-normal">minutes</span>
                  </span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="180"
                  step="5"
                  value={avgDurationMins}
                  onChange={(e) => setAvgDurationMins(Number(e.target.value))}
                  className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <SliderScale min={20} max={180} defaultValue={60} minLabel="20 min" maxLabel="180 min" />
              </div>

              {/* Slider 3: Competitor Capex */}
              <div>
                <div className="flex flex-wrap justify-between items-baseline gap-x-3 gap-y-1 mb-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Competitor Capex Benchmark
                  </label>
                  <span className="ml-auto whitespace-nowrap font-mono text-base sm:text-lg font-bold text-zinc-200">
                    {formatCurrency(competitorCapex)}
                  </span>
                </div>
                <input
                  type="range"
                  min="2500000"
                  max="12000000"
                  step="250000"
                  value={competitorCapex}
                  onChange={(e) => setCompetitorCapex(Number(e.target.value))}
                  className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-zinc-300"
                />
                <SliderScale min={2500000} max={12000000} defaultValue={6000000} minLabel="₹25L" maxLabel="₹1.20 Cr" />
              </div>

              {/* Slider 4: Annual Maintenance (AMC) */}
              <div>
                <div className="flex flex-wrap justify-between items-baseline gap-x-3 gap-y-1 mb-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Competitor AMC / Service Agreement
                  </label>
                  <span className="ml-auto whitespace-nowrap font-mono text-base sm:text-lg font-bold text-zinc-200">
                    {formatCurrency(competitorAmc)} <span className="text-xs text-zinc-400 font-normal">/ yr</span>
                  </span>
                </div>
                <input
                  type="range"
                  min="200000"
                  max="1500000"
                  step="25000"
                  value={competitorAmc}
                  onChange={(e) => setCompetitorAmc(Number(e.target.value))}
                  className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-zinc-300"
                />
                <SliderScale min={200000} max={1500000} defaultValue={699000} minLabel="₹2L/yr" maxLabel="₹15L/yr" />
              </div>

              {/* Slider 5: Capital Rate / Financing */}
              <div>
                <div className="flex flex-wrap justify-between items-baseline gap-x-3 gap-y-1 mb-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Hospital Capital / Financing Rate
                  </label>
                  <span className="ml-auto whitespace-nowrap font-mono text-base sm:text-lg font-bold text-amber-400">
                    {capitalRate}% <span className="text-xs text-zinc-400 font-normal">per annum</span>
                  </span>
                </div>
                <input
                  type="range"
                  min="6"
                  max="24"
                  step="1"
                  value={capitalRate}
                  onChange={(e) => setCapitalRate(Number(e.target.value))}
                  className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
                <SliderScale min={6} max={24} defaultValue={12} minLabel="6% (Prime)" maxLabel="24%" />
              </div>

              {/* Summary Stats Strip */}
              <div className="p-4 rounded-2xl bg-black/40 border border-zinc-800 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-zinc-300">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-zinc-400" />
                  <span>Annual Operating Procedure Minutes:</span>
                </div>
                <span className="ml-auto whitespace-nowrap font-mono text-white font-bold">
                  {economics.annualMinutes.toLocaleString()} min / year
                </span>
              </div>
            </div>

            {/* Right Calculations & ₹97L Comparison Display */}
            <div className="lg:col-span-6 p-6 sm:p-10 rounded-3xl bg-zinc-900/80 border border-zinc-800/80 shadow-2xl relative overflow-hidden flex flex-col justify-between">
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full pointer-events-none" />

              <div>
                <span className="text-xs font-semibold tracking-[0.16em] text-zinc-400 uppercase">
                  {economics.termYears}-YEAR CUMULATIVE FINANCIAL IMPACT
                </span>

                {/* Customer Advantage Badge / Hero Card */}
                <div className="mt-4 p-6 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-zinc-900/90 to-teal-500/10 border-2 border-emerald-500/50 shadow-inner">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <TrendingDown className="w-4 h-4" /> Estimated Customer Advantage
                    </span>
                    <span className="whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-400 text-black">
                      {economics.savingsPercent}% Lower Modelled Cost
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl sm:text-5xl font-black text-white font-mono tracking-tight">
                      Save {formatRawCurrency(economics.customerAdvantageSavings)}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 mt-2">
                    Modelled savings against conventional imported equipment purchase (Capex financed at {capitalRate}%, {economics.termYears} years AMC).
                  </p>
                </div>

                {/* Comparison Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                  <div className="p-4 rounded-2xl bg-black/40 border border-zinc-800/90">
                    <span className="text-xs text-zinc-400 block mb-1">UnivLabs Freedom Plan Outlay</span>
                    <span className="text-xl sm:text-2xl font-bold font-mono block whitespace-nowrap text-emerald-400">
                      {formatCurrency(economics.totalFreedomCost)}
                    </span>
                    <span className="text-[11px] text-zinc-400 block mt-1">
                      Privilege Retainer + Usage ({formatRate(economics.avgMinuteCost)}/m avg)
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-black/40 border border-zinc-800/90">
                    <span className="text-xs text-zinc-400 block mb-1">Imported Benchmark Outlay</span>
                    <span className="text-xl sm:text-2xl font-bold font-mono block whitespace-nowrap text-zinc-400 line-through">
                      {formatCurrency(economics.competitorTotalCost)}
                    </span>
                    <span className="text-[11px] text-zinc-400 block mt-1">
                      Capex ({formatCurrency(economics.competitorFinancedCapex)}) + AMC ({formatCurrency(economics.competitorTotalAmc)})
                    </span>
                  </div>
                </div>

                {/* Dynamic SVG Comparison Bar */}
                <div className="mt-6 p-4 rounded-2xl bg-black/40 border border-zinc-800">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-zinc-400 mb-2">
                    <span className="font-semibold uppercase tracking-wider text-white">5-Year TCO Visualizer</span>
                    <span className="font-mono text-emerald-400">Freedom vs Capex Outlay</span>
                  </div>

                  {/* Competitor Bar */}
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-[11px] font-mono text-zinc-400 mb-1">
                        <span>Imported Benchmark:</span>
                        <span>{formatCurrency(economics.competitorTotalCost)}</span>
                      </div>
                      <div className="w-full h-3 bg-zinc-800 rounded-full overflow-hidden flex">
                        <div className="h-full bg-rose-500/70" style={{ width: `${economics.capexSharePercent}%` }} title="Financed Capex" />
                        <div className="h-full bg-amber-500/70" style={{ width: `${100 - economics.capexSharePercent}%` }} title="AMC" />
                      </div>
                    </div>

                    {/* Freedom Bar */}
                    <div>
                      <div className="flex justify-between text-[11px] font-mono text-emerald-400 mb-1">
                        <span>UnivLabs Freedom:</span>
                        <span className="font-bold">{formatCurrency(economics.totalFreedomCost)}</span>
                      </div>
                      <div className="w-full h-3 bg-zinc-800 rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-emerald-400"
                          style={{
                            width: `${Math.min(100, Math.max(10, Math.round((economics.totalFreedomCost / economics.competitorTotalCost) * 100)))}%`
                          }}
                          title="Freedom Total Outlay"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Year 1-5 rate schedule table */}
                <div className="mt-6 pt-6 border-t border-zinc-800">
                  <div className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span>Year-by-Year Freedom Billing</span>
                    <span className="font-mono text-emerald-400">100% Tax Deductible OpEx</span>
                  </div>
                  <div className={`grid gap-2 text-center text-xs ${economics.yearlyData.length === 3 ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-5'}`}>
                    {economics.yearlyData.map((data, idx) => (
                      <div key={idx} className="bg-zinc-800/30 p-2 rounded-xl border border-zinc-800">
                        <span className="text-xs text-zinc-400 block font-mono">Yr {data.year}</span>
                        <span className="block whitespace-nowrap font-mono text-zinc-200 font-semibold">{formatCurrency(data.annualUsageCost)}</span>
                        <span className="text-xs text-emerald-400 block font-mono mt-0.5">{formatRate(data.rate)}/m</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Duo */}
              <div className="mt-8 pt-6 border-t border-zinc-800 space-y-3">
                <button
                  type="button"
                  onClick={() => setIsDemoDrawerOpen(true)}
                  className="w-full flex items-center justify-center gap-2 py-4 px-6 rounded-2xl font-bold text-sm text-black bg-emerald-400 hover:bg-emerald-300 shadow-sm transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-black" />
                  Book a Demo with This Configuration
                </button>
                <Link
                  to={isLoggedIn ? '/roi-studio' : '/login?redirect=/roi-studio'}
                  className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold text-xs text-zinc-300 hover:text-white bg-zinc-900 border border-zinc-700/80 hover:bg-zinc-800 transition-colors"
                >
                  <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                  Open Full Multi-Tower Commercial ROI Studio
                  <ExternalLink className="w-3.5 h-3.5 ml-1 text-zinc-400" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. 8-Step Journey Path ("FROM SELECTION TO SURGERY") */}
      <section id="eight-step-path" className="scroll-mt-16 lg:scroll-mt-[72px] py-12 md:py-16 relative border-t border-zinc-800/80 bg-zinc-950/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto mb-8 md:mb-10">
            <span className="text-xs font-semibold tracking-[0.16em] text-emerald-400 uppercase">
              HOW IT WORKS
            </span>
            <h2 className="text-balance text-3xl sm:text-4xl font-black text-white tracking-tight mt-2">
              Seven Steps from Selection to Surgery
            </h2>
            <p className="mt-4 text-pretty text-zinc-400 text-base sm:text-lg">
              From choosing a system to your first billed procedure, with a real 5-day trial before you commit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {EIGHT_STEPS.map((item, idx) => (
              <div
                key={idx}
                className={`p-6 rounded-3xl border transition-all shadow-lg flex flex-col justify-between ${
                  item.step === '05'
                    ? 'bg-emerald-950/20 border-emerald-500/50 hover:border-emerald-400 shadow-sm'
                    : item.step === 'Optional'
                    ? 'bg-cyan-950/20 border-cyan-500/50 hover:border-cyan-400'
                    : 'bg-zinc-900/70 border-zinc-800/80 hover:border-zinc-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl font-black font-mono text-emerald-400 tracking-tight">
                      {item.step}
                    </span>
                    <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold uppercase whitespace-nowrap bg-zinc-800 text-zinc-300 border border-zinc-700">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white tracking-tight lg:min-h-[3.5rem]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-zinc-300 mt-2.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {item.step === '02' && (
                  <Link
                    to="/login"
                    className="mt-6 w-full py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 transition-colors text-center block cursor-pointer"
                  >
                    Start Registration ↗
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Clinical Specs Comparison Matrix */}
      <section id="specs" className="scroll-mt-16 lg:scroll-mt-[72px] py-12 md:py-16 relative border-t border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto mb-8 md:mb-10">
            <span className="text-xs font-semibold tracking-[0.16em] text-emerald-400 uppercase">
              TECHNICAL COMPARISON
            </span>
            <h2 className="text-balance text-3xl sm:text-4xl font-black text-white tracking-tight mt-2">
              Clinical Engineering Specifications
            </h2>
            <p className="mt-4 text-pretty text-zinc-400 text-base sm:text-lg">
              Benchmarked against leading legacy German &amp; Japanese endoscopic towers.
            </p>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-zinc-800/80 bg-zinc-900/60 shadow-2xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-zinc-800 bg-black/40 text-xs font-bold uppercase tracking-wider text-zinc-400">
                  <th className="py-4 px-6">Specification Parameter</th>
                  <th className="py-4 px-6 text-cyan-400">Spectra ICG 4K</th>
                  <th className="py-4 px-6 text-emerald-400">Lumina 4K UHD</th>
                  <th className="py-4 px-6 text-amber-400">SurgiStart</th>
                  <th className="py-4 px-6 text-zinc-400">Legacy Imported Benchmarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60 font-sans text-zinc-300 text-xs">
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-4 px-6 font-semibold text-white">Sensor Resolution &amp; Frame Rate</td>
                  <td className="py-4 px-6 font-mono text-cyan-300">3840×2160 @ 60 FPS (Dual Prism)</td>
                  <td className="py-4 px-6 font-mono text-emerald-300">3840×2160 @ 60 FPS</td>
                  <td className="py-4 px-6 font-mono text-amber-300">1920×1080 @ 60 FPS</td>
                  <td className="py-4 px-6 font-mono text-zinc-400">3840×2160 @ 30/60 FPS</td>
                </tr>
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-4 px-6 font-semibold text-white">Light Source Architecture</td>
                  <td className="py-4 px-6">Dual NIR 805nm + Solid LED</td>
                  <td className="py-4 px-6">Solid-State Hybrid LED (3,500 lm)</td>
                  <td className="py-4 px-6">High-Lumen Medical LED</td>
                  <td className="py-4 px-6">300W Xenon Bulb (500hr Life)</td>
                </tr>
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-4 px-6 font-semibold text-white">Glass-to-Glass Latency</td>
                  <td className="py-4 px-6 font-mono text-cyan-300">&lt; 5.2 ms</td>
                  <td className="py-4 px-6 font-mono text-emerald-300">&lt; 4.8 ms</td>
                  <td className="py-4 px-6 font-mono text-amber-300">&lt; 4.5 ms</td>
                  <td className="py-4 px-6 font-mono text-zinc-400">12 - 25 ms</td>
                </tr>
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-4 px-6 font-semibold text-white">Fluorescence Mode</td>
                  <td className="py-4 px-6 font-semibold text-cyan-300">Real-time Overlay + Heatmap</td>
                  <td className="py-4 px-6 text-zinc-400">Standard White Light</td>
                  <td className="py-4 px-6 text-zinc-400">Full HD White Light</td>
                  <td className="py-4 px-6 text-zinc-400">Optional ({formatCurrency(4000000)} Add-on)</td>
                </tr>
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-4 px-6 font-semibold text-white">Capital Expenditure (Capex)</td>
                  <td colSpan={3} className="py-4 px-6 text-center font-bold text-emerald-400 font-mono">{currency === 'USD' ? '$0' : '₹0'} (Zero Capex)</td>
                  <td className="py-4 px-6 font-bold text-rose-400 font-mono">{formatCurrency(6000000)} - {formatCurrency(12000000)}</td>
                </tr>
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-4 px-6 font-semibold text-white">Annual Maintenance (AMC / CMC)</td>
                  <td colSpan={3} className="py-4 px-6 text-center font-semibold text-emerald-400">Included in the per-minute rate</td>
                  <td className="py-4 px-6 font-mono text-zinc-400">{formatCurrency(699000)} / year recurring</td>
                </tr>
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-4 px-6 font-semibold text-white">Network Failure Tolerance</td>
                  <td colSpan={3} className="py-4 px-6 text-center font-mono text-emerald-300">16-Hour Cryptographic Grace</td>
                  <td className="py-4 px-6 font-mono text-zinc-400">Hardware Lock / Dongle</td>
                </tr>
                <tr className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-4 px-6 font-semibold text-white">Medical Compliance</td>
                  <td colSpan={3} className="py-4 px-6 text-center">FDA 21 CFR 820 / Part 11</td>
                  <td className="py-4 px-6">IEC 60601-1</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 7. Interactive Optical Visualizer Section */}
      <section id="optical-visualizer" className="scroll-mt-16 lg:scroll-mt-[72px] py-12 md:py-16 relative border-t border-zinc-800/80 bg-black/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto mb-8 md:mb-10">
            <span className="text-xs font-semibold tracking-[0.16em] text-emerald-400 uppercase">
              OPTICAL ENGINE SIMULATOR
            </span>
            <h2 className="text-balance text-3xl sm:text-4xl font-black text-white tracking-tight mt-2">
              Dual-Band Surgical Optical Engine
            </h2>
            <p className="mt-4 text-pretty text-zinc-300 text-base sm:text-lg">
              Simulate live intra-operative endoscopy switching between calibrated 4K White Light and 805nm dual-laser indocyanine green (ICG) fluorescence perfusion mapping.
            </p>
          </div>

          {/* Mode Switcher Toggle Bar */}
          <div className="max-w-3xl mx-auto mb-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-2 bg-zinc-900/90 rounded-2xl border border-zinc-800/90 shadow-xl">
              <button
                type="button"
                onClick={() => setOpticalMode('white-light')}
                className={`flex items-center gap-3.5 p-4 rounded-xl text-left transition-all cursor-pointer ${
                  opticalMode === 'white-light'
                    ? 'bg-zinc-800 border-2 border-emerald-500/80 shadow-sm'
                    : 'bg-zinc-900/50 border border-transparent hover:bg-zinc-800/60'
                }`}
              >
                <div className={`p-2.5 rounded-lg flex-shrink-0 ${
                  opticalMode === 'white-light'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-zinc-800 text-zinc-400'
                }`}>
                  <Sun className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white text-sm">White Light 4K UHD</span>
                    <span className="flex-shrink-0 whitespace-nowrap px-2 py-0.5 rounded text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      60 FPS
                    </span>
                  </div>
                  <span className="text-xs text-zinc-400 block mt-0.5">
                    High-CRI 98.4 · 5700K Daylight Spectrum
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setOpticalMode('nir-icg')}
                className={`flex items-center gap-3.5 p-4 rounded-xl text-left transition-all cursor-pointer ${
                  opticalMode === 'nir-icg'
                    ? 'bg-zinc-800 border-2 border-cyan-500/80 shadow-sm'
                    : 'bg-zinc-900/50 border border-transparent hover:bg-zinc-800/60'
                }`}
              >
                <div className={`p-2.5 rounded-lg flex-shrink-0 ${
                  opticalMode === 'nir-icg'
                    ? 'bg-cyan-500/20 text-cyan-400'
                    : 'bg-zinc-800 text-zinc-400'
                }`}>
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white text-sm">NIR ICG Fluorescence</span>
                    <span className="flex-shrink-0 whitespace-nowrap px-2 py-0.5 rounded text-xs font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                      805nm LASER
                    </span>
                  </div>
                  <span className="text-xs text-zinc-400 block mt-0.5">
                    Microvascular Perfusion &amp; Biliary Heatmap
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Surgical Display Monitor Housing */}
          <div className="relative rounded-3xl bg-zinc-900/90 border-2 border-zinc-800 shadow-sm p-3 sm:p-5">
            {/* Monitor Top Bezel Indicators */}
            <div className="flex items-center justify-between gap-3 px-3 py-2 text-xs font-mono text-zinc-400 border-b border-zinc-800 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`flex-shrink-0 w-2.5 h-2.5 rounded-full ${isFrozen ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'}`} />
                <span className="whitespace-nowrap font-bold text-zinc-200">
                  {isFrozen ? 'PAUSED / BUFFERED' : 'LIVE SURGICAL FEED'}
                </span>
                <span className="hidden sm:inline text-zinc-500">|</span>
                <span className="hidden sm:inline whitespace-nowrap text-zinc-300">UL-SURG-DISP-55 4K</span>
              </div>
              <div className="flex items-center gap-4 flex-shrink-0">
                <span className="hidden md:inline whitespace-nowrap text-zinc-400">LATENCY: &lt; 4.8ms</span>
                <span className="whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-bold bg-zinc-800 text-zinc-200 border border-zinc-700">
                  {opticalMode === 'white-light' ? 'WL 4K UHD' : 'NIR ICG 805nm'}
                </span>
              </div>
            </div>

            {/* Surgical Monitor Screen Area */}
            <div className="tw-native relative w-full aspect-[16/9] max-h-[440px] bg-[#05070a] rounded-2xl overflow-hidden border border-zinc-800/80">
              {/* Corner HUD Telemetry Overlays */}
              <div className="absolute top-2 left-2 sm:top-4 sm:left-4 z-20 pointer-events-none flex flex-col items-start gap-1 text-[9px] sm:text-[11px] font-mono">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-black/75 border border-zinc-700/80 text-white">
                  <span className={`w-2 h-2 rounded-full ${isFrozen ? 'bg-amber-400' : 'bg-emerald-400 animate-ping'}`} />
                  <span className="font-bold">3840×2160 UHD</span>
                  <span className="text-emerald-400">@ 60.0 FPS</span>
                </div>
                <div className="hidden sm:block px-2.5 py-0.5 rounded bg-black/60 text-zinc-400 border border-zinc-800/60">
                  SONY 1/1.8" EXMOR R · BT.2020
                </div>
              </div>

              <div className="absolute top-4 right-4 z-20 pointer-events-none hidden sm:flex flex-col items-end gap-1 text-[11px] font-mono">
                {opticalMode === 'white-light' ? (
                  <>
                    <div className="px-2.5 py-1 rounded bg-black/75 border border-emerald-500/40 text-emerald-300 font-bold">
                      CRI: 98.4 Ra · 5700K DAYLIGHT
                    </div>
                    <div className="px-2.5 py-0.5 rounded bg-black/60 text-zinc-400 border border-zinc-800/60">
                      ILLUMINATION: 3,500 LUMENS (HYBRID)
                    </div>
                  </>
                ) : (
                  <>
                    <div className="px-2.5 py-1 rounded bg-black/75 border border-cyan-500/40 text-cyan-300 font-bold">
                      LASER: 805nm DUAL-DIODE (120mW)
                    </div>
                    <div className="px-2.5 py-0.5 rounded bg-black/60 text-cyan-400 border border-zinc-800/60">
                      EMISSION BAND: 835nm LONG-PASS
                    </div>
                  </>
                )}
              </div>

              <div className="absolute bottom-2 left-2 sm:bottom-4 sm:left-4 z-20 pointer-events-none flex flex-col items-start gap-1 text-[9px] sm:text-[11px] font-mono">
                {opticalMode === 'white-light' ? (
                  <div className="px-2.5 py-1 rounded bg-black/75 border border-zinc-700/80 text-zinc-300">
                    AUTO-IRIS: 1/250s · APERTURE F1.8 · GAIN +0.0dB
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="px-2.5 py-1 rounded bg-black/80 border border-emerald-500/50 text-emerald-300 font-bold">
                      PERFUSION INDEX: 94.8%
                    </div>
                    <div className="px-2.5 py-1 rounded bg-black/80 border border-cyan-500/50 text-cyan-300 font-bold">
                      NIR SNR: 48.2 dB
                    </div>
                  </div>
                )}
              </div>

              <div className="absolute bottom-4 right-4 z-20 pointer-events-none hidden md:flex flex-col items-end gap-1 text-[11px] font-mono">
                <div className="px-2.5 py-1 rounded bg-black/75 border border-zinc-700/80 text-zinc-300">
                  ICD TELEMETRY: OK (mTLS 1.3) · 38.4°C
                </div>
              </div>

              {/* Endoscopic Mock SVG Canvas */}
              <svg
                viewBox="0 0 960 540"
                className="w-full h-full select-none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  {/* Cavity Backgrounds */}
                  <radialGradient id="wl-cavity-bg" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#2c0b0e" />
                    <stop offset="65%" stopColor="#140305" />
                    <stop offset="100%" stopColor="#050102" />
                  </radialGradient>

                  <radialGradient id="nir-cavity-bg" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#0c1622" />
                    <stop offset="65%" stopColor="#05090f" />
                    <stop offset="100%" stopColor="#020305" />
                  </radialGradient>

                  {/* Organ Tissue Gradients */}
                  <linearGradient id="liver-tissue-wl" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#9f1239" />
                    <stop offset="40%" stopColor="#881337" />
                    <stop offset="80%" stopColor="#4c0519" />
                  </linearGradient>

                  <linearGradient id="liver-tissue-nir" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1e293b" />
                    <stop offset="50%" stopColor="#111827" />
                    <stop offset="100%" stopColor="#0b0f17" />
                  </linearGradient>

                  <linearGradient id="gallbladder-wl" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#65a30d" />
                    <stop offset="50%" stopColor="#4d7c0f" />
                    <stop offset="100%" stopColor="#365314" />
                  </linearGradient>

                  <linearGradient id="gallbladder-nir" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1f2937" />
                    <stop offset="100%" stopColor="#0f172a" />
                  </linearGradient>

                  {/* False Color Perfusion Palettes */}
                  <linearGradient id="perfusion-emerald" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#34d399" />
                    <stop offset="50%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>

                  <linearGradient id="perfusion-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="50%" stopColor="#06b6d4" />
                    <stop offset="100%" stopColor="#0284c7" />
                  </linearGradient>

                  <linearGradient id="perfusion-spectral" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ef4444" />
                    <stop offset="35%" stopColor="#eab308" />
                    <stop offset="70%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>

                  {/* Circular Endoscope Mask */}
                  <clipPath id="endoscope-aperture">
                    <circle cx="480" cy="270" r="235" />
                  </clipPath>
                </defs>

                {/* Outer Masked Laparoscopic Field */}
                <g clipPath="url(#endoscope-aperture)">
                  {/* Cavity Background */}
                  <rect
                    x="0"
                    y="0"
                    width="960"
                    height="540"
                    fill={opticalMode === 'white-light' ? 'url(#wl-cavity-bg)' : 'url(#nir-cavity-bg)'}
                  />

                  {/* Peritoneal Tissue Layer (Hepatic Right & Left Lobe) */}
                  <path
                    d="M 270 140 C 350 90, 560 90, 680 150 C 750 200, 780 320, 720 400 C 660 480, 480 490, 340 460 C 240 430, 210 320, 240 230 Z"
                    fill={opticalMode === 'white-light' ? 'url(#liver-tissue-wl)' : 'url(#liver-tissue-nir)'}
                    stroke={opticalMode === 'white-light' ? '#be123c' : '#334155'}
                    strokeWidth="2"
                    opacity="0.95"
                  />

                  {/* Falciform Ligament */}
                  <path
                    d="M 470 110 C 475 200, 485 300, 470 440"
                    fill="none"
                    stroke={opticalMode === 'white-light' ? '#f43f5e' : '#1e293b'}
                    strokeWidth="3"
                    strokeDasharray="4 2"
                    opacity="0.6"
                  />

                  {/* Gallbladder Anatomy */}
                  <path
                    d="M 520 250 C 560 230, 610 260, 620 310 C 630 360, 580 400, 540 390 C 510 380, 495 340, 505 300 Z"
                    fill={opticalMode === 'white-light' ? 'url(#gallbladder-wl)' : 'url(#gallbladder-nir)'}
                    stroke={opticalMode === 'white-light' ? '#84cc16' : '#334155'}
                    strokeWidth="2"
                  />

                  {/* Vascular Arborization & Biliary Tract */}
                  <g opacity={opticalMode === 'white-light' ? 0.9 : 0.25}>
                    <path
                      d="M 370 410 Q 400 350 430 310 T 470 240 T 450 170"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 430 310 Q 480 300 520 280"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 470 240 Q 530 220 570 190"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Cystic Duct & Common Bile Duct (WL Mode) */}
                  {opticalMode === 'white-light' && (
                    <g>
                      <path
                        d="M 515 310 C 490 320, 460 350, 450 420"
                        fill="none"
                        stroke="#a3e635"
                        strokeWidth="4"
                        strokeLinecap="round"
                        opacity="0.85"
                      />
                      <path
                        d="M 450 330 Q 430 370 420 440"
                        fill="none"
                        stroke="#84cc16"
                        strokeWidth="3"
                        strokeLinecap="round"
                        opacity="0.75"
                      />
                    </g>
                  )}

                  {/* Specular Moist Sheen */}
                  {opticalMode === 'white-light' && (
                    <g opacity="0.35">
                      <path
                        d="M 320 210 Q 370 170 440 180"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="5"
                        strokeLinecap="round"
                        filter="blur(2px)"
                      />
                    </g>
                  )}

                  {/* NIR ICG Fluorescence Perfusion False-Color Heatmap Layer */}
                  {opticalMode === 'nir-icg' && (
                    <g
                      opacity={(icgIntensity / 100).toFixed(2)}
                      className={!isFrozen ? 'animate-pulse' : ''}
                      style={{ animationDuration: '3s' }}
                    >
                      {/* Biliary Drainage Tract with vivid fluorescence */}
                      <path
                        d="M 515 310 C 490 320, 460 350, 450 420"
                        fill="none"
                        stroke={
                          colorPalette === 'emerald'
                            ? 'url(#perfusion-emerald)'
                            : colorPalette === 'cyan'
                            ? 'url(#perfusion-cyan)'
                            : 'url(#perfusion-spectral)'
                        }
                        strokeWidth="9"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 450 330 Q 430 370 420 440"
                        fill="none"
                        stroke={
                          colorPalette === 'emerald'
                            ? 'url(#perfusion-emerald)'
                            : colorPalette === 'cyan'
                            ? 'url(#perfusion-cyan)'
                            : 'url(#perfusion-spectral)'
                        }
                        strokeWidth="7"
                        strokeLinecap="round"
                      />

                      {/* Cystic Artery & Node of Calot Perfusion */}
                      <circle
                        cx="495"
                        cy="305"
                        r="18"
                        fill={
                          colorPalette === 'emerald'
                            ? '#34d399'
                            : colorPalette === 'cyan'
                            ? '#38bdf8'
                            : '#ef4444'
                        }
                        opacity="0.8"
                      />

                      {/* Microvascular capillary blush in liver parenchyma */}
                      <path
                        d="M 350 200 Q 380 240 430 260 T 520 230"
                        fill="none"
                        stroke={
                          colorPalette === 'emerald'
                            ? '#10b981'
                            : colorPalette === 'cyan'
                            ? '#06b6d4'
                            : '#eab308'
                        }
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray="6 4"
                      />
                    </g>
                  )}

                  {/* Optical Reticle Crosshairs */}
                  {showReticle && (
                    <g opacity="0.4" stroke="#ffffff" strokeWidth="1">
                      <line x1="480" y1="240" x2="480" y2="300" />
                      <line x1="450" y1="270" x2="510" y2="270" />
                      <circle cx="480" cy="270" r="12" fill="none" strokeDasharray="2 2" />
                    </g>
                  )}
                </g>
              </svg>
            </div>

            {/* Monitor Control Bar */}
            <div className="mt-4 pt-3 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-zinc-300">
              <div className="flex items-center gap-3">
                <span className="text-zinc-500 uppercase">Perfusion Palette:</span>
                <div className="flex items-center gap-1.5 bg-zinc-800/80 p-1 rounded-lg border border-zinc-700/60">
                  <button
                    type="button"
                    onClick={() => setColorPalette('emerald')}
                    className={`px-2.5 py-1 rounded cursor-pointer ${
                      colorPalette === 'emerald' ? 'bg-emerald-500 text-black font-bold' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Emerald
                  </button>
                  <button
                    type="button"
                    onClick={() => setColorPalette('cyan')}
                    className={`px-2.5 py-1 rounded cursor-pointer ${
                      colorPalette === 'cyan' ? 'bg-cyan-500 text-black font-bold' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Cyan
                  </button>
                  <button
                    type="button"
                    onClick={() => setColorPalette('spectral')}
                    className={`px-2.5 py-1 rounded cursor-pointer ${
                      colorPalette === 'spectral' ? 'bg-amber-500 text-black font-bold' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Spectral
                  </button>
                </div>
              </div>

              {/* Intensity Slider */}
              <div className="flex items-center gap-2">
                <span className="text-zinc-500">ICG INTENSITY:</span>
                <input
                  type="range"
                  min="20"
                  max="100"
                  value={icgIntensity}
                  onChange={(e) => setIcgIntensity(Number(e.target.value))}
                  className="w-24 h-1.5 bg-zinc-800 rounded appearance-none cursor-pointer accent-cyan-400"
                />
                <span className="w-8 text-right font-bold text-cyan-400">{icgIntensity}%</span>
              </div>

              {/* Toggles */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowReticle(!showReticle)}
                  className={`px-3 py-1 rounded-lg border text-xs cursor-pointer ${
                    showReticle ? 'bg-zinc-800 text-white border-zinc-600' : 'bg-transparent text-zinc-500 border-zinc-800'
                  }`}
                >
                  RETICLE: {showReticle ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsFrozen(!isFrozen)}
                  className={`px-3 py-1 rounded-lg border text-xs cursor-pointer ${
                    isFrozen ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-zinc-800 text-white border-zinc-600'
                  }`}
                >
                  {isFrozen ? 'PAUSED' : 'LIVE'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Surgical AI & Robotics Ecosystem Section */}
      <section className="py-12 md:py-16 relative border-t border-zinc-800/80 bg-zinc-950/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto mb-8 md:mb-10">
            <span className="text-xs font-semibold tracking-[0.16em] text-emerald-400 uppercase">
              SURGICAL INTELLIGENCE ARCHITECTURE
            </span>
            <h2 className="text-balance text-3xl sm:text-4xl font-black text-white tracking-tight mt-2">
              CogniAxis.AI &amp; Robotic Integration
            </h2>
            <p className="mt-4 text-pretty text-zinc-400 text-base sm:text-lg">
              Extending surgical visualization beyond optical boundaries with embedded neural inference and microrobotic telemetry.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* 1. AxisEdge+ */}
            <div className="p-8 rounded-3xl bg-zinc-900/70 border border-zinc-800/80 shadow-xl flex flex-col justify-between hover:border-emerald-500/40 transition-all">
              <div>
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 w-fit mb-5">
                  <BrainCircuit className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white tracking-tight">AxisEdge+ Neural Engine</h3>
                <p className="text-xs text-zinc-300 mt-3 leading-relaxed">
                  Real-time FPGA neural inference running directly at the tower. Provides instant intra-operative anatomical segmentation, boundary hazard warnings, and Strasberg critical safety view detection.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-zinc-800 text-[11px] font-mono text-emerald-400">
                &lt; 3ms Edge Latency · Zero Cloud Dependence
              </div>
            </div>

            {/* 2. SurgiVault */}
            <div className="p-8 rounded-3xl bg-zinc-900/70 border border-zinc-800/80 shadow-xl flex flex-col justify-between hover:border-blue-500/40 transition-all">
              <div>
                <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 w-fit mb-5">
                  <HardDrive className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white tracking-tight">SurgiVault Archive</h3>
                <p className="text-xs text-zinc-300 mt-3 leading-relaxed">
                  Cryptographically secured 4K surgical video storage with automated 21 CFR Part 11 electronic audit ledger, indexed procedure telemetry, and HIPAA-compliant clinician access.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-zinc-800 text-[11px] font-mono text-blue-400">
                Immutable SHA-256 Hash Chain
              </div>
            </div>

            {/* 3. SurgiBot */}
            <div className="p-8 rounded-3xl bg-zinc-900/70 border border-zinc-800/80 shadow-xl flex flex-col justify-between hover:border-blue-500/40 transition-all">
              <div>
                <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 w-fit mb-5">
                  <Bot className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white tracking-tight">SurgiBot Robotics Link</h3>
                <p className="text-xs text-zinc-300 mt-3 leading-relaxed">
                  Seamless kinematic integration with next-generation laparoscopic micro-manipulators and robotic arm holders. Provides active tremor cancellation and tele-surgical control.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-zinc-800 text-[11px] font-mono text-blue-400">
                Sub-Millimeter Motion Damping
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9a. FAQ */}
      <section id="faq" className="scroll-mt-16 lg:scroll-mt-[72px] py-12 md:py-16 relative border-t border-zinc-800/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 md:mb-10">
            <span className="text-xs font-semibold tracking-[0.16em] text-emerald-400 uppercase">FAQ</span>
            <h2 className="text-balance text-3xl sm:text-4xl font-black text-white tracking-tight mt-2">
              Common Questions
            </h2>
          </div>
          <div className="space-y-3">
            <details className="group p-5 rounded-2xl bg-zinc-900/70 border border-zinc-800/80 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none">
                <span className="text-sm sm:text-base font-bold text-white">How is usage billed?</span>
                <ChevronDown className="w-4 h-4 flex-shrink-0 text-zinc-400 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm text-zinc-300 leading-relaxed">You are billed only for the minutes the tower runs during procedures, invoiced monthly. The per-minute rate steps down each year of the plan, and high-volume months are billed at a lower overage rate.</p>
            </details>
            <details className="group p-5 rounded-2xl bg-zinc-900/70 border border-zinc-800/80 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none">
                <span className="text-sm sm:text-base font-bold text-white">What happens if the internet drops during surgery?</span>
                <ChevronDown className="w-4 h-4 flex-shrink-0 text-zinc-400 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm text-zinc-300 leading-relaxed">Nothing changes in the theatre. The tower keeps working offline, so a network outage never locks you out mid-procedure.</p>
            </details>
            <details className="group p-5 rounded-2xl bg-zinc-900/70 border border-zinc-800/80 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none">
                <span className="text-sm sm:text-base font-bold text-white">Who maintains the system?</span>
                <ChevronDown className="w-4 h-4 flex-shrink-0 text-zinc-400 transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm text-zinc-300 leading-relaxed">UnivLabs does. Servicing is part of the plan, and a failed unit is replaced on site with a hot-swap spare.</p>
            </details>
          </div>
        </div>
      </section>

      {/* 10. Reach Us — univlabs.in contact-page layout: full blue panel under the site header */}
      {isReachDrawerOpen && (
        <div
          className="fixed inset-x-0 bottom-0 top-[64px] lg:top-[80px] z-30 overflow-y-auto bg-[#176bba] text-[#ffffff] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Reach UnivLabs"
        >
          <div className="w-full min-h-full px-5 sm:px-8 lg:px-24 py-6 lg:py-[clamp(20px,3vh,40px)] flex flex-col">
            <div className="w-full grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] flex-1 gap-12 xl:gap-24 items-stretch">
              {/* Left: heading + direct contact details */}
              <div className="flex flex-col">
                <h2 className="text-[32px] xl:text-[46px] leading-[1.08] font-bold uppercase tracking-[-0.01em] text-[#ffffff] [text-wrap:balance]">
                  Commercial, Institutional &amp; Support Connect.
                </h2>
                <div className="mt-6 h-[2px] w-12 bg-[#ffffff]/60" aria-hidden="true" />

                <dl className="mt-8 divide-y divide-[#ffffff]/20 border-b border-[#ffffff]/20 [&>div:first-child]:border-t [&>div:first-child]:border-[#ffffff]/20 text-[14px] text-[#ffffff]">
                  <div className="py-3.5">
                    <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[#ffffff]/75">
                      Direct Communications Channel · SLA &lt; 4 Hours
                    </dt>
                    <dd className="mt-1.5 space-y-0.5">
                      <div>+91 124 456 7890</div>
                      <div>sales@univlabs.in</div>
                    </dd>
                  </div>
                  <div className="py-3.5">
                    <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[#ffffff]/75">Support</dt>
                    <dd className="mt-1.5 space-y-0.5">
                      <div>080 4895 7537</div>
                      <div>support@univlabs.in</div>
                    </dd>
                  </div>
                  <div className="py-3.5">
                    <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[#ffffff]/75">Address</dt>
                    <dd className="mt-1.5 leading-relaxed">UnivLabs Technologies, Electronic City, Sector 18, Gurugram, India</dd>
                  </div>
                </dl>
              </div>

              {/* Right: boxed enquiry form */}
              <form onSubmit={handleInquirySubmit} className="border border-[#ffffff]/30 p-6 sm:p-7 flex flex-col justify-between gap-[clamp(14px,2.6vh,36px)]">
                <div className="space-y-5">
                <h3 className="text-[20px] font-medium uppercase tracking-[0.01em] text-[#ffffff]">Inquiry</h3>

                {inquiryError && (
                  <div className="p-3 bg-[#ffffff] text-[#b91c1c] text-xs font-semibold">{inquiryError}</div>
                )}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#ffffff] mb-2">
                    Inquiry Category / Department *
                  </label>
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
                    {[
                      { id: 'HOSPITAL_ONBOARDING', label: 'Hospital Onboarding', desc: 'Deploy towers in new facility' },
                      { id: 'DISTRIBUTOR_PARTNERSHIP', label: 'Distributor Partnership', desc: 'Regional dealership network' },
                      { id: 'TECHNICAL_SUPPORT', label: 'Technical Support', desc: 'Clinical & hardware engineers' },
                      { id: 'GENERAL_COMMERCIAL', label: 'Commercial & Financial', desc: 'Custom terms & corporate' },
                    ].map((cat) => {
                      const selected = inquiryForm.category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setInquiryForm({ ...inquiryForm, category: cat.id as any })}
                          aria-pressed={selected}
                          className={`px-3 py-2 border text-left transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#ffffff] border-[#ffffff] text-[#176bba]'
                              : 'bg-transparent border-[#ffffff]/40 text-[#ffffff] hover:border-[#ffffff]'
                          }`}
                        >
                          <div className="text-[12px] font-bold leading-snug">{cat.label}</div>
                          <div className={`text-xs mt-0.5 leading-snug ${selected ? 'text-[#176bba]/80' : 'text-[#ffffff]/70'}`}>{cat.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-[clamp(12px,2.6vh,32px)]">
                  {[
                    { key: 'name', label: 'Full Name *', type: 'text', required: true, placeholder: 'Dr. Rajesh / Executive Name' },
                    { key: 'organization', label: 'Organization / Hospital *', type: 'text', required: true, placeholder: 'Apollo Healthcare / Partner MedTech' },
                    { key: 'email', label: 'Official Email Address *', type: 'email', required: true, placeholder: 'contact@institution.org' },
                    { key: 'phone', label: 'Phone Number (+91/Intl) *', type: 'tel', required: true, placeholder: '+91 98100 12345' },
                    { key: 'designation', label: 'Professional Designation', type: 'text', required: false, placeholder: 'Managing Director / HOD Surgery' },
                    { key: 'cityState', label: 'City & State', type: 'text', required: false, placeholder: 'Bengaluru, Karnataka' },
                  ].map((f) => (
                    <div key={f.key}>
                      <label
                        htmlFor={`reach-${f.key}`}
                        className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#ffffff] mb-1.5"
                      >
                        {f.label}
                      </label>
                      <input
                        id={`reach-${f.key}`}
                        type={f.type}
                        required={f.required}
                        placeholder={f.placeholder}
                        value={inquiryForm[f.key as 'name' | 'organization' | 'designation' | 'cityState' | 'email' | 'phone']}
                        onChange={(e) => setInquiryForm({ ...inquiryForm, [f.key]: e.target.value })}
                        className="w-full h-9 px-3 bg-[#ffffff] border-0 text-[13px] text-[#0f3f7a] focus:outline-none focus:ring-2 focus:ring-[#ffffff]/60"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label
                    htmlFor="reach-message"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#ffffff] mb-1.5"
                  >
                    Inquiry Details &amp; Specific Requirements *
                  </label>
                  <textarea
                    id="reach-message"
                    rows={3}
                    required
                    placeholder="Describe your surgical vision requirements, facility scale, partnership territory, or technical queries..."
                    value={inquiryForm.message}
                    onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                    className="w-full h-[clamp(72px,15vh,170px)] px-3 py-2.5 bg-[#ffffff] border-0 text-[13px] text-[#0f3f7a] resize-none focus:outline-none focus:ring-2 focus:ring-[#ffffff]/60"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <label className="flex items-center gap-2.5 text-[12px] text-[#ffffff] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      required
                      className="w-4 h-4 shrink-0 accent-[#ffffff] cursor-pointer"
                    />
                    I consent to UnivLabs contacting me about this enquiry.
                  </label>
                  <button
                    type="submit"
                    className="h-9 px-5 inline-flex items-center rounded-full bg-[#ffffff] text-[#176bba] text-[11px] font-bold uppercase tracking-[0.1em] hover:bg-[#eef5fc] transition-colors cursor-pointer"
                  >
                    Submit Inquiry ↘
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* 11. Dedicated 5-Day Clinical Demonstration Request Drawer */}
      {isDemoDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/80 transition-opacity cursor-pointer"
            onClick={() => setIsDemoDrawerOpen(false)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
            <div className="w-screen max-w-xl bg-zinc-950 border-l border-zinc-800 shadow-2xl flex flex-col">
              {/* Drawer Header */}
              <div className="px-6 py-5 border-b border-zinc-800 flex items-start justify-between gap-4 bg-zinc-900">
                <div className="flex items-start gap-3">
                  <UnivLabsLogo className="w-8 h-8 mt-0.5" />
                  <div>
                    <h3 className="text-lg font-bold text-white leading-tight">Book a 5-Day Clinical Demo</h3>
                    <p className="mt-1 text-sm text-zinc-400">A complete tower in your theatre, with an on-site specialist.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDemoDrawerOpen(false)}
                  aria-label="Close"
                  className="p-2 -mr-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Scrollable Form */}
              <form onSubmit={handleLeadSubmit} className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
                {formError && (
                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm font-medium">
                    {formError}
                  </div>
                )}

                {/* Section 1: Contact details */}
                <fieldset className="space-y-4">
                  <legend className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-400 mb-4">Your details</legend>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:items-end">
                    <div>
                      <label htmlFor="demo-name" className="block text-sm font-medium text-zinc-300 mb-1.5">
                        Full name <span className="text-rose-400">*</span>
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="demo-name"
                          type="text"
                          required
                          autoComplete="name"
                          placeholder="Your name"
                          value={leadForm.name}
                          onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                          className="w-full h-11 pl-9 pr-3 bg-zinc-900 border border-zinc-700 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="demo-title" className="block text-sm font-medium text-zinc-300 mb-1.5">
                        Job title
                      </label>
                      <input
                        id="demo-title"
                        type="text"
                        autoComplete="organization-title"
                        placeholder="e.g. Chief Surgeon"
                        value={leadForm.title}
                        onChange={(e) => setLeadForm({ ...leadForm, title: e.target.value })}
                        className="w-full h-11 px-3 bg-zinc-900 border border-zinc-700 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>

                    <div>
                      <label htmlFor="demo-hospital" className="block text-sm font-medium text-zinc-300 mb-1.5">
                        Hospital or clinic <span className="text-rose-400">*</span>
                      </label>
                      <div className="relative">
                        <Building className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="demo-hospital"
                          type="text"
                          required
                          autoComplete="organization"
                          placeholder="Hospital name"
                          value={leadForm.hospitalName}
                          onChange={(e) => setLeadForm({ ...leadForm, hospitalName: e.target.value })}
                          className="w-full h-11 pl-9 pr-3 bg-zinc-900 border border-zinc-700 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="demo-city" className="block text-sm font-medium text-zinc-300 mb-1.5">
                        City and state <span className="text-rose-400">*</span>
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="demo-city"
                          type="text"
                          required
                          placeholder="e.g. Pune, Maharashtra"
                          value={leadForm.cityState}
                          onChange={(e) => setLeadForm({ ...leadForm, cityState: e.target.value })}
                          className="w-full h-11 pl-9 pr-3 bg-zinc-900 border border-zinc-700 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="demo-email" className="block text-sm font-medium text-zinc-300 mb-1.5">
                        Work email <span className="text-rose-400">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="demo-email"
                          type="email"
                          required
                          autoComplete="email"
                          placeholder="name@hospital.org"
                          value={leadForm.email}
                          onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                          className="w-full h-11 pl-9 pr-3 bg-zinc-900 border border-zinc-700 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="demo-phone" className="block text-sm font-medium text-zinc-300 mb-1.5">
                        Phone <span className="text-rose-400">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="demo-phone"
                          type="tel"
                          required
                          autoComplete="tel"
                          placeholder="+91"
                          value={leadForm.phone}
                          onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                          className="w-full h-11 pl-9 pr-3 bg-zinc-900 border border-zinc-700 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        />
                      </div>
                    </div>
                  </div>
                </fieldset>

                {/* Section 2: Demo details */}
                <fieldset className="space-y-4 pt-6 border-t border-zinc-800">
                  <legend className="sr-only">Demo details</legend>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-400">Demo details</p>

                  <div>
                    <span className="block text-sm font-medium text-zinc-300 mb-1.5">
                      System to evaluate <span className="text-rose-400">*</span>
                    </span>
                    <div role="radiogroup" aria-label="System to evaluate" className="grid grid-cols-3 gap-2">
                      {['Spectra ICG 4K', 'Lumina 4K UHD', 'SurgiStart'].map((sys) => (
                        <button
                          key={sys}
                          type="button"
                          role="radio"
                          aria-checked={leadForm.system === sys}
                          onClick={() => setLeadForm({ ...leadForm, system: sys })}
                          className={`h-11 px-2 rounded-xl border text-sm font-semibold transition-colors text-center cursor-pointer ${
                            leadForm.system === sys
                              ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white'
                          }`}
                        >
                          {sys}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:items-end">
                    <div>
                      <label htmlFor="demo-volume" className="block text-sm font-medium text-zinc-300 mb-1.5">
                        Monthly cases
                      </label>
                      <select
                        id="demo-volume"
                        value={leadForm.monthlyVolume}
                        onChange={(e) => setLeadForm({ ...leadForm, monthlyVolume: e.target.value })}
                        className="w-full h-11 px-3 bg-zinc-900 border border-zinc-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
                      >
                        <option value="< 15 cases/month">Fewer than 15</option>
                        <option value="15 - 30 cases/month">15 – 30</option>
                        <option value="30 - 60 cases/month">30 – 60</option>
                        <option value="60+ cases/month">More than 60</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="demo-speciality" className="block text-sm font-medium text-zinc-300 mb-1.5">
                        Speciality
                      </label>
                      <select
                        id="demo-speciality"
                        value={leadForm.speciality}
                        onChange={(e) => setLeadForm({ ...leadForm, speciality: e.target.value })}
                        className="w-full h-11 px-3 bg-zinc-900 border border-zinc-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
                      >
                        <option value="Laparoscopic GI / General">Laparoscopic GI / General</option>
                        <option value="HPB & Liver Surgery">HPB &amp; Liver Surgery</option>
                        <option value="Gynaecological Laparoscopy">Gynaecological Laparoscopy</option>
                        <option value="Urology & Endourology">Urology &amp; Endourology</option>
                        <option value="Bariatric & Metabolic">Bariatric &amp; Metabolic</option>
                        <option value="Surgical Oncology">Surgical Oncology</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="demo-urgency" className="block text-sm font-medium text-zinc-300 mb-1.5">
                      Preferred start
                    </label>
                    <select
                      id="demo-urgency"
                      value={leadForm.urgency}
                      onChange={(e) => setLeadForm({ ...leadForm, urgency: e.target.value })}
                      className="w-full h-11 px-3 bg-zinc-900 border border-zinc-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
                    >
                      <option value="Immediate (Next 7-10 Days)">As soon as possible (7–10 days)</option>
                      <option value="Within 3-4 Weeks">Within 3–4 weeks</option>
                      <option value="Next Month / Planning Stage">Next month or later</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="demo-notes" className="block text-sm font-medium text-zinc-300 mb-1.5">
                      Notes <span className="font-normal text-zinc-500">(optional)</span>
                    </label>
                    <textarea
                      id="demo-notes"
                      rows={3}
                      placeholder="Scope sizes, light cables or anything else we should bring"
                      value={leadForm.notes}
                      onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
                      className="w-full px-3 py-2.5 bg-zinc-900 border border-zinc-700 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 resize-y"
                    />
                  </div>
                </fieldset>

                <button
                  type="submit"
                  className="w-full h-12 px-6 rounded-xl font-semibold text-base text-black bg-emerald-400 hover:bg-emerald-300 shadow-sm transition-colors cursor-pointer"
                >
                  Request Demo
                </button>
              </form>

              {/* Drawer Footer Contact */}
              <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-900 flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-400">
                <span>Prefer to talk?</span>
                <div className="flex items-center gap-4">
                  <a href="tel:+918048957537" className="flex items-center gap-1.5 hover:text-white transition-colors">
                    <Phone className="w-4 h-4 text-emerald-400" />
                    080 4895 7537
                  </a>
                  <a href="mailto:clinical-trials@univlabs.in" className="flex items-center gap-1.5 hover:text-white transition-colors">
                    <Mail className="w-4 h-4 text-emerald-400" />
                    clinical-trials@univlabs.in
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 12. Reach Us Inquiry Confirmation Modal */}
      {isReachConfirmModalOpen && submittedInquiry && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/85 cursor-pointer"
            onClick={() => setIsReachConfirmModalOpen(false)}
          />

          <div className="relative bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-black text-white">Inquiry Received &amp; Logged</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Your message has been assigned to the UnivLabs commercial &amp; clinical operations desk.
              </p>

              {/* Reference Tracking ID Card */}
              <div className="mt-6 p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                <div className="text-left">
                  <span className="text-xs text-zinc-400 uppercase tracking-wider font-mono block">Inquiry Reference ID</span>
                  <span className="text-base sm:text-lg font-mono font-black text-emerald-400">
                    {submittedInquiry.id}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(submittedInquiry.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-mono text-white transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedCode ? 'COPIED!' : 'COPY'}
                </button>
              </div>

              {/* Inquiry Summary */}
              <div className="mt-4 p-4 rounded-2xl bg-black/40 border border-zinc-800 text-left text-xs space-y-1.5 font-mono text-zinc-300">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Category:</span>
                  <span className="text-cyan-400 font-bold">{submittedInquiry.category.replace(/_/g, ' ')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Organization:</span>
                  <span className="text-white font-semibold">{submittedInquiry.organization}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Requester:</span>
                  <span className="text-white">{submittedInquiry.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Response SLA:</span>
                  <span className="text-emerald-400 font-semibold">&lt; 4 Business Hours</span>
                </div>
              </div>

              {/* SLA Steps */}
              <div className="mt-5 text-left text-xs text-zinc-400 space-y-2">
                <div className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-xs flex items-center justify-center flex-shrink-0 mt-0.5">1</span>
                  <span>Inquiry routed to regional directorate and commercial desk.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-xs flex items-center justify-center flex-shrink-0 mt-0.5">2</span>
                  <span>A dedicated representative will contact you via phone or email within 4 hours.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-xs flex items-center justify-center flex-shrink-0 mt-0.5">3</span>
                  <span>Formal documentation, pricing schedules, or partnership contracts delivered.</span>
                </div>
              </div>

              {/* Hotline */}
              <div className="mt-6 pt-4 border-t border-zinc-800 text-xs text-zinc-400 flex items-center justify-between">
                <span>Direct Hotline:</span>
                <span className="font-mono text-emerald-400 font-bold">+91 124 456 7890</span>
              </div>

              <button
                type="button"
                onClick={() => setIsReachConfirmModalOpen(false)}
                className="mt-6 w-full py-3 rounded-xl font-bold text-xs text-white bg-zinc-800 hover:bg-zinc-700 transition-colors cursor-pointer uppercase tracking-wider"
              >
                Close &amp; Return to Portal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 13. Clinical Demo Request Confirmation Modal */}
      {isConfirmModalOpen && submittedLead && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/85 cursor-pointer"
            onClick={() => setIsConfirmModalOpen(false)}
          />

          <div className="relative bg-zinc-950 border border-zinc-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-black text-white">Clinical Demo Request Confirmed</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Your request has been logged into the UnivLabs institutional dispatch ledger.
              </p>

              {/* Reference Tracking ID Card */}
              <div className="mt-6 p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                <div className="text-left">
                  <span className="text-xs text-zinc-400 uppercase tracking-wider font-mono block">Reference Tracking ID</span>
                  <span className="text-base sm:text-lg font-mono font-black text-emerald-400">
                    {submittedLead.id}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(submittedLead.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-mono text-white transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedCode ? 'COPIED!' : 'COPY'}
                </button>
              </div>

              {/* Lead Summary */}
              <div className="mt-4 p-4 rounded-2xl bg-black/40 border border-zinc-800 text-left text-xs space-y-1.5 font-mono text-zinc-300">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Hospital:</span>
                  <span className="text-white font-semibold">{submittedLead.hospitalName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Requester:</span>
                  <span className="text-white">{submittedLead.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">System:</span>
                  <span className="text-cyan-400 font-bold">{submittedLead.system}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Target Window:</span>
                  <span className="text-emerald-400">{submittedLead.urgency}</span>
                </div>
              </div>

              {/* SLA Steps */}
              <div className="mt-5 text-left text-xs text-zinc-400 space-y-2">
                <div className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-xs flex items-center justify-center flex-shrink-0 mt-0.5">1</span>
                  <span>A Clinical Application Director will call you within 4 hours to verify OT specifications.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-xs flex items-center justify-center flex-shrink-0 mt-0.5">2</span>
                  <span>System tower and sterile optics are prepared for transit with express cold-seal packaging.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-xs flex items-center justify-center flex-shrink-0 mt-0.5">3</span>
                  <span>UnivLabs specialist arrives on site to configure the tower and support your first surgical cases.</span>
                </div>
              </div>

              {/* Hotline */}
              <div className="mt-6 pt-4 border-t border-zinc-800 text-xs text-zinc-400 flex items-center justify-between">
                <span>Coordinator Hotline:</span>
                <span className="font-mono text-emerald-400 font-bold">080 4895 7537</span>
              </div>

              <button
                type="button"
                onClick={() => setIsConfirmModalOpen(false)}
                className="mt-6 w-full py-3 rounded-xl font-bold text-xs text-white bg-zinc-800 hover:bg-zinc-700 transition-colors cursor-pointer uppercase tracking-wider"
              >
                Close &amp; Return to Portal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. Footer */}
      <footer className="border-t border-zinc-800/80 bg-zinc-950 pt-14 pb-28 lg:pb-12 text-zinc-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
            {/* Col 1 */}
            <div className="space-y-4 md:col-span-2">
              <div className="flex items-center gap-3">
                <UnivLabsLogo className="w-8 h-8" />
                <span className="text-base font-bold text-white tracking-tight">UnivLabs Technologies</span>
              </div>
              <p className="text-zinc-400 text-xs max-w-md leading-relaxed">
                Pioneering high-precision medical imaging, surgical endoscopic visualization, and IoT-enabled surgical freedom subscription infrastructure in India.
              </p>
              <div className="flex items-center gap-4 text-xs font-mono text-zinc-400 pt-2">
                <a href="tel:+918048957537" className="flex items-center gap-1.5 hover:text-white transition-colors">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  080 4895 7537
                </a>
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-emerald-400" />
                  support@univlabs.in
                </span>
              </div>
            </div>

            {/* Col 2 */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Surgical Systems</h4>
              <ul className="space-y-2 text-zinc-400">
                <li><button onClick={() => scrollToSection('system-spectra')} className="hover:text-white transition-colors cursor-pointer">Spectra ICG 4K</button></li>
                <li><button onClick={() => scrollToSection('system-lumina')} className="hover:text-white transition-colors cursor-pointer">Lumina 4K UHD</button></li>
                <li><button onClick={() => scrollToSection('system-surgistart')} className="hover:text-white transition-colors cursor-pointer">SurgiStart</button></li>
                <li><button onClick={() => scrollToSection('optical-visualizer')} className="hover:text-white transition-colors cursor-pointer">Optical Engine Simulator</button></li>
                <li><button onClick={() => scrollToSection('specs')} className="hover:text-white transition-colors cursor-pointer">Technical Specifications</button></li>
              </ul>
            </div>

            {/* Col 3 */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Get Started</h4>
              <ul className="space-y-2 text-zinc-400">
                <li><button onClick={() => scrollToSection('eight-step-path')} className="hover:text-white transition-colors cursor-pointer">How It Works</button></li>
                <li><button onClick={() => scrollToSection('calculator')} className="hover:text-white transition-colors cursor-pointer">Cost Calculator</button></li>
                <li><button onClick={() => scrollToSection('faq')} className="hover:text-white transition-colors cursor-pointer">FAQ</button></li>
                <li><button onClick={() => setIsReachDrawerOpen(true)} className="hover:text-white transition-colors cursor-pointer">Contact Us</button></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-zinc-800/80">
            <div className="flex flex-col sm:flex-row items-center justify-between text-[11px] text-zinc-400 gap-2">
              <p>© 2026 UnivLabs Technologies Private Limited. All rights reserved.</p>
              <div className="flex items-center gap-4">
                <a href="https://www.univlabs.in/privacy" target="_blank" rel="noopener noreferrer" className="hover:text-white underline-offset-4 hover:underline">Privacy Policy</a>
                <span>•</span>
                <span>Terms of Service</span>
                <span>•</span>
                <span>Regulatory Compliance</span>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {showStickyCta && !mobileMenuOpen && !isDemoDrawerOpen && !isReachDrawerOpen && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 px-4 py-3 bg-[#ffffff]/95 border-t border-[#dbe7f5] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setIsDemoDrawerOpen(true)}
            className="w-full py-3 rounded-full font-bold text-sm text-black bg-emerald-400 hover:bg-emerald-300 transition-colors cursor-pointer"
          >
            Book 5-Day Clinical Demo
          </button>
        </div>
      )}
    </div>
  );
};

export default LandingPage;
