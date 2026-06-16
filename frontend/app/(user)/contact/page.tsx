import {
  Building2,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  MapPin,
  CheckCircle2,
  Headset,
  MessageCircle,
  Info,
  ExternalLink,
  ScrollText,
} from 'lucide-react';
import ContactInfoCard from '@/components/user/contact/ContactInfoCard';
import SendReportForm from '@/components/user/contact/SendReportForm';

const RESOURCES = [
  { icon: <Clock size={16} />, title: 'Operational Hours', sub: '06:00 - 22:00 Daily' },
  { icon: <ScrollText size={16} />, title: 'Parking Rules', sub: 'View official campus guidelines' },
  { icon: <Info size={16} />, title: 'Visitor Information', sub: 'Guest pass procedures' },
];

export default function ContactPage() {
  return (
    <div className="p-6 md:p-8 flex flex-col gap-6 max-w-7xl mx-auto w-full">
      {/* Header */}
      <header>
        <h1 className="text-2xl font-bold text-brand-navy">Need Help?</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-muted">
          Contact the DinusPark parking management team for assistance, reports, or information
          regarding campus smart parking facilities.
        </p>
      </header>

      {/* Contact channel cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <ContactInfoCard
          tone="blue"
          icon={<Building2 size={18} />}
          title="Parking Management Office"
          rows={[
            { icon: <Phone size={15} />, text: '+62 24 123 4567' },
            { icon: <Mail size={15} />, text: 'admin@dinuspark.ac.id' },
            { icon: <Clock size={15} />, text: '08:00 - 17:00 (Mon-Fri)' },
          ]}
        />
        <ContactInfoCard
          tone="gold"
          highlighted
          icon={<ShieldCheck size={18} />}
          title="Security / Operator"
          rows={[
            { icon: <Phone size={15} />, text: '+62 24 999 0000', strong: true },
            { icon: <MapPin size={15} />, text: 'Main Gate Control Room' },
            { icon: <CheckCircle2 size={15} />, text: '24/7 Response Team' },
          ]}
        />
        <ContactInfoCard
          tone="gray"
          icon={<Headset size={18} />}
          title="Technical Support"
          rows={[
            { icon: <MessageCircle size={15} />, text: 'Live App Chat' },
            { icon: <Mail size={15} />, text: 'support@dinuspark.tech' },
            { icon: <Clock size={15} />, text: '08:00 - 21:00 Daily' },
          ]}
        />
      </section>

      {/* Form + resources */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2">
          <SendReportForm />
        </div>

        <div className="flex flex-col gap-4">
          {RESOURCES.map((r) => (
            <button
              key={r.title}
              type="button"
              className="flex items-center gap-3 rounded-2xl bg-surface p-4 shadow-sm border border-slate-200 text-left hover:border-brand-navy/30 transition-colors"
            >
              <span className="inline-flex rounded-lg bg-slate-100 p-2 text-ink-muted">{r.icon}</span>
              <span className="flex flex-col">
                <span className="text-sm font-bold text-ink">{r.title}</span>
                <span className="text-xs text-ink-muted">{r.sub}</span>
              </span>
            </button>
          ))}

          {/* Office location card */}
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 shadow-sm h-44 bg-brand-navy">
            <img
              src="/parking-scene.svg"
              alt="Office location"
              className="absolute inset-0 h-full w-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-navy/80 via-transparent to-transparent" />
            <div className="absolute left-4 bottom-4 right-4 flex items-end justify-between text-white">
              <div>
                <p className="text-sm font-bold">Office Location</p>
                <p className="text-xs text-white/80">Main Campus, Wing C1</p>
              </div>
              <ExternalLink size={18} className="opacity-90" />
            </div>
          </div>
        </div>
      </section>

      {/* Status bar */}
      <div className="flex flex-wrap items-center gap-5 border-t border-slate-200 pt-4 text-xs text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-brand-gold" />
          Operator Online
        </span>
        <span className="flex items-center gap-1.5">
          <CheckCircle2 size={13} className="text-green-500" />
          System Active
        </span>
        <span className="flex items-center gap-1.5">
          <Clock size={13} />
          Last Sync: Just Now
        </span>
      </div>
    </div>
  );
}
