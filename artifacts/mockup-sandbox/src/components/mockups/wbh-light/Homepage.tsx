import React, { useState } from 'react';
import { 
  BarChart3, 
  Settings, 
  LayoutDashboard, 
  Star, 
  CheckCircle2, 
  ArrowRight, 
  Menu, 
  X,
  PlayCircle
} from 'lucide-react';

export function Homepage() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white font-sans text-[#4B5563] selection:bg-[#2BB5B2] selection:text-white">
      {/* Sticky Nav */}
      <nav className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Logo */}
            <div className="flex-shrink-0 flex items-center">
              <a href="#" className="text-2xl font-black tracking-tight text-[#0A1628]">
                WashBiz<span className="text-[#2BB5B2]">Hub</span>
              </a>
            </div>

            {/* Desktop Menu */}
            <div className="hidden md:flex items-center space-x-8">
              <div className="flex space-x-6">
                {['Buy', 'Equipment', 'Funding', 'Operate', 'Learn', 'Community'].map((item) => (
                  <a key={item} href="#" className="text-sm font-medium text-[#4B5563] hover:text-[#0A1628] transition-colors">
                    {item}
                  </a>
                ))}
              </div>
              <div className="flex items-center space-x-4 pl-4 border-l border-gray-200">
                <a href="#" className="text-sm font-semibold text-[#0A1628] hover:text-[#2BB5B2] transition-colors">
                  Sign In
                </a>
                <a href="#" className="inline-flex items-center justify-center px-5 py-2.5 border border-transparent text-sm font-semibold rounded-lg text-white bg-[#2BB5B2] hover:bg-[#239996] shadow-sm transition-all hover:shadow">
                  Get Started
                </a>
              </div>
            </div>

            {/* Mobile menu button */}
            <div className="md:hidden flex items-center">
              <button 
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="text-[#0A1628] hover:text-[#2BB5B2]"
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-gray-100">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              {['Buy', 'Equipment', 'Funding', 'Operate', 'Learn', 'Community'].map((item) => (
                <a key={item} href="#" className="block px-3 py-2 rounded-md text-base font-medium text-[#4B5563] hover:text-[#0A1628] hover:bg-gray-50">
                  {item}
                </a>
              ))}
              <div className="pt-4 pb-2 border-t border-gray-100 flex flex-col space-y-2 px-3">
                <a href="#" className="block text-center px-4 py-2 border border-gray-200 rounded-md text-base font-medium text-[#0A1628] hover:bg-gray-50">
                  Sign In
                </a>
                <a href="#" className="block text-center px-4 py-2 border border-transparent rounded-md text-base font-medium text-white bg-[#2BB5B2] hover:bg-[#239996]">
                  Get Started
                </a>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 lg:pt-32 lg:pb-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="lg:grid lg:grid-cols-12 lg:gap-16 items-center">
            <div className="lg:col-span-6 text-center lg:text-left mb-16 lg:mb-0">
              <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-teal-50 border border-teal-100 text-sm font-semibold text-[#2BB5B2] mb-6">
                <span className="flex h-2 w-2 rounded-full bg-[#2BB5B2] mr-2"></span>
                The #1 Platform for Laundry Investors
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-[#0A1628] tracking-tight leading-[1.1] mb-6">
                The Operating System for <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2BB5B2] to-[#1D8280]">Laundromat Owners</span>
              </h1>
              <p className="text-lg sm:text-xl text-[#4B5563] mb-10 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                End-to-end tools for strategy, funding, and growth. From analyzing locations to managing daily operations, we give you the data-driven edge to scale your portfolio.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start space-y-4 sm:space-y-0 sm:space-x-4">
                <a href="#" className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 border border-transparent text-base font-bold rounded-xl text-white bg-[#2BB5B2] hover:bg-[#239996] shadow-lg shadow-teal-500/30 transition-all hover:-translate-y-0.5">
                  Start Free Trial
                </a>
                <a href="#" className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 border border-gray-200 text-base font-bold rounded-xl text-[#0A1628] bg-white hover:bg-gray-50 hover:border-gray-300 transition-all">
                  <PlayCircle className="w-5 h-5 mr-2 text-[#4B5563]" />
                  See Tools in Action
                </a>
              </div>
            </div>
            
            <div className="lg:col-span-6">
              {/* Placeholder Image Gradient */}
              <div className="relative rounded-2xl overflow-hidden shadow-2xl aspect-[4/3] bg-gradient-to-br from-[#0A1628] via-[#112a46] to-[#2BB5B2]">
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] opacity-50"></div>
                
                {/* Mock UI Overlay */}
                <div className="absolute inset-x-8 bottom-0 top-12 bg-white rounded-t-xl shadow-2xl overflow-hidden border border-white/20">
                  <div className="h-10 border-b border-gray-100 flex items-center px-4 space-x-2 bg-gray-50/50">
                    <div className="w-3 h-3 rounded-full bg-red-400"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                    <div className="w-3 h-3 rounded-full bg-green-400"></div>
                  </div>
                  <div className="p-6 grid grid-cols-2 gap-4">
                    <div className="h-24 bg-gray-100 rounded-lg animate-pulse"></div>
                    <div className="h-24 bg-teal-50 rounded-lg animate-pulse"></div>
                    <div className="col-span-2 h-40 bg-gray-50 rounded-lg animate-pulse border border-gray-100 mt-2"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
          <div className="border-t border-b border-gray-100 py-8 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
            <div className="pt-4 sm:pt-0">
              <p className="text-4xl font-extrabold text-[#0A1628] tracking-tight">80,000+</p>
              <p className="text-sm font-medium text-[#4B5563] mt-2 uppercase tracking-wide">Active Members</p>
            </div>
            <div className="pt-4 sm:pt-0">
              <p className="text-4xl font-extrabold text-[#0A1628] tracking-tight">212</p>
              <p className="text-sm font-medium text-[#4B5563] mt-2 uppercase tracking-wide">Data Tools & Models</p>
            </div>
            <div className="pt-4 sm:pt-0">
              <p className="text-4xl font-extrabold text-[#2BB5B2] tracking-tight">$4.2B</p>
              <p className="text-sm font-medium text-[#4B5563] mt-2 uppercase tracking-wide">Opportunities Tracked</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Column Tools Grid */}
      <section className="py-24 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0A1628] mb-4">Intelligence for every stage</h2>
            <p className="text-lg text-[#4B5563]">
              Stop guessing. Start knowing. Our suite of professional tools removes the blind spots from laundromat investing.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-lg transition-all group">
              <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <BarChart3 className="w-6 h-6 text-[#2BB5B2]" />
              </div>
              <h3 className="text-xl font-bold text-[#0A1628] mb-3">CLEANBI Explorer</h3>
              <p className="text-[#4B5563] mb-6 leading-relaxed">
                Hyper-local demographic analysis and competitor mapping. Find the perfect location before anyone else does.
              </p>
              <a href="#" className="inline-flex items-center text-[#2BB5B2] font-semibold hover:text-[#1D8280]">
                Try it now <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </a>
            </div>

            {/* Card 2 */}
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-lg transition-all group">
              <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Settings className="w-6 h-6 text-[#2BB5B2]" />
              </div>
              <h3 className="text-xl font-bold text-[#0A1628] mb-3">Equipment Vault</h3>
              <p className="text-[#4B5563] mb-6 leading-relaxed">
                Accurate appraisal tools and performance tracking for commercial washers and dryers. Know what it's worth.
              </p>
              <a href="#" className="inline-flex items-center text-[#2BB5B2] font-semibold hover:text-[#1D8280]">
                Try it now <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </a>
            </div>

            {/* Card 3 */}
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-lg transition-all group">
              <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <LayoutDashboard className="w-6 h-6 text-[#2BB5B2]" />
              </div>
              <h3 className="text-xl font-bold text-[#0A1628] mb-3">My Laundromat</h3>
              <p className="text-[#4B5563] mb-6 leading-relaxed">
                Your centralized operational dashboard. Track revenue, monitor utilities, and manage maintenance schedules.
              </p>
              <a href="#" className="inline-flex items-center text-[#2BB5B2] font-semibold hover:text-[#1D8280]">
                Try it now <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof Strip */}
      <section className="py-24 bg-white border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold text-[#0A1628] mb-4">Trusted by top operators</h2>
            <div className="flex justify-center items-center space-x-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} className="w-5 h-5 text-[#C8A661] fill-current" />
              ))}
              <span className="ml-2 font-medium text-[#0A1628]">4.9/5 from 2,000+ reviews</span>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                quote: "CLEANBI Explorer helped me avoid a terrible location that looked great on paper. The demographic insights literally saved me $400k.",
                name: "Marcus T.",
                role: "Owner, 3 Locations in TX"
              },
              {
                quote: "The Equipment Vault appraisals gave me the exact data I needed to negotiate $45,000 off my last acquisition. Invaluable.",
                name: "Sarah J.",
                role: "First-time Buyer"
              },
              {
                quote: "I used to manage my utilities and maintenance in messy spreadsheets. My Laundromat dashboard automated all of it.",
                name: "David R.",
                role: "Multi-store Operator"
              }
            ].map((testimonial, i) => (
              <div key={i} className="p-8 rounded-2xl bg-[#F8FAFC] relative">
                <Star className="w-8 h-8 text-[#C8A661]/20 absolute top-6 right-6 fill-current" />
                <p className="text-[#0A1628] text-lg font-medium leading-relaxed mb-6">
                  "{testimonial.quote}"
                </p>
                <div>
                  <p className="font-bold text-[#0A1628]">{testimonial.name}</p>
                  <p className="text-sm text-[#4B5563]">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Teaser */}
      <section className="py-24 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0A1628] mb-4">Simple, transparent pricing</h2>
            <p className="text-lg text-[#4B5563]">Start for free, upgrade when you need more power.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto items-center">
            {/* Free */}
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
              <h3 className="text-xl font-bold text-[#0A1628] mb-2">Basic</h3>
              <p className="text-[#4B5563] mb-6">For exploring the industry.</p>
              <div className="mb-6">
                <span className="text-4xl font-extrabold text-[#0A1628]">$0</span>
                <span className="text-[#4B5563]">/mo</span>
              </div>
              <ul className="space-y-4 mb-8">
                {['Community access', 'Basic location search', 'Industry news'].map((feature, i) => (
                  <li key={i} className="flex items-center text-[#4B5563]">
                    <CheckCircle2 className="w-5 h-5 text-[#2BB5B2] mr-3 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              <button className="w-full py-3 px-4 border border-gray-200 rounded-xl font-semibold text-[#0A1628] hover:bg-gray-50 transition-colors">
                Create Free Account
              </button>
            </div>

            {/* Pro */}
            <div className="bg-white rounded-2xl p-8 shadow-xl border-2 border-[#2BB5B2] relative transform md:-translate-y-4">
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <span className="bg-[#C8A661] text-white text-xs font-bold uppercase tracking-wider py-1 px-3 rounded-full">
                  Most Popular
                </span>
              </div>
              <h3 className="text-xl font-bold text-[#0A1628] mb-2">Pro Operator</h3>
              <p className="text-[#4B5563] mb-6">For serious buyers and owners.</p>
              <div className="mb-6">
                <span className="text-4xl font-extrabold text-[#0A1628]">$49</span>
                <span className="text-[#4B5563]">/mo</span>
              </div>
              <ul className="space-y-4 mb-8">
                {['Full CLEANBI access', 'Unlimited appraisals', 'Operational dashboard', 'Pro community forum'].map((feature, i) => (
                  <li key={i} className="flex items-center text-[#0A1628] font-medium">
                    <CheckCircle2 className="w-5 h-5 text-[#2BB5B2] mr-3 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              <button className="w-full py-3 px-4 rounded-xl font-bold text-white bg-[#2BB5B2] hover:bg-[#239996] shadow-md shadow-teal-500/20 transition-colors">
                Start Pro Trial
              </button>
            </div>

            {/* Enterprise */}
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
              <h3 className="text-xl font-bold text-[#0A1628] mb-2">Enterprise</h3>
              <p className="text-[#4B5563] mb-6">For multi-store syndicates.</p>
              <div className="mb-6">
                <span className="text-4xl font-extrabold text-[#0A1628]">Custom</span>
              </div>
              <ul className="space-y-4 mb-8">
                {['API access', 'Custom integrations', 'Dedicated account rep', 'Team permissions'].map((feature, i) => (
                  <li key={i} className="flex items-center text-[#4B5563]">
                    <CheckCircle2 className="w-5 h-5 text-[#2BB5B2] mr-3 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              <button className="w-full py-3 px-4 border border-gray-200 rounded-xl font-semibold text-[#0A1628] hover:bg-gray-50 transition-colors">
                Contact Sales
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0A1628] text-white pt-20 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-16">
            <div className="col-span-2">
              <a href="#" className="text-2xl font-black tracking-tight text-white mb-6 block">
                WashBiz<span className="text-[#2BB5B2]">Hub</span>
              </a>
              <p className="text-gray-400 max-w-sm mb-6 leading-relaxed">
                The operating system for the modern laundromat industry. Data, tools, and community to help you buy, run, and scale.
              </p>
              <div className="flex space-x-4">
                {/* Social icons placeholders */}
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#2BB5B2] transition-colors cursor-pointer">
                  <div className="w-4 h-4 bg-white rounded-sm"></div>
                </div>
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#2BB5B2] transition-colors cursor-pointer">
                  <div className="w-4 h-4 bg-white rounded-sm"></div>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-bold mb-6 text-white">Platform</h4>
              <ul className="space-y-4 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">CLEANBI Explorer</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Equipment Vault</a></li>
                <li><a href="#" className="hover:text-white transition-colors">My Laundromat</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold mb-6 text-white">Resources</h4>
              <ul className="space-y-4 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Industry Reports</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Funding Guide</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Community</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-bold mb-6 text-white">Company</h4>
              <ul className="space-y-4 text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Partners</a></li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center text-sm text-gray-400">
            <p>© {new Date().getFullYear()} WashBizHub. All rights reserved.</p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
