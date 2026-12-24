import {
  HeartPulse, Activity, Gauge, Clock, Music,
  Sparkles, SlidersHorizontal, Repeat,
} from "lucide-react";
import type { ServiceData } from "@/lib/service-types";
import { getAescapeBookingCta } from "@/lib/booking";

export const aescape: ServiceData = {
  slug: "aescape",
  breadcrumb: "Services > Recovery & Relaxation",
  h1: "Recovery Massage in Prosper, TX",
  heroImage: "/images/20231212_Maku_Aescape_1613_R3_full_ShopifyOptimized.webp",

  whatHeading: "Relaxation and recovery, made just for you",
  whatParagraphs: [
    "Aescape gives you a deep, satisfying massage that melts away tension across your back, shoulders, glutes, and legs. It gently reads your body and adapts to you, so every movement lands right where you need it, at exactly the pressure you love. You stay comfortable and fully clothed the whole time, with no oils and nothing to wipe off afterward.",
    "Best of all, it is massage on your terms. Take 15 minutes to unwind on a lunch break or a full hour to truly recover, choose your music, and adjust anything as you go. No appointment to chase, no waiting around. And because it remembers your favorite settings, your perfect massage is ready and waiting every time you come back.",
  ],

  treatsHeading: "What you'll feel",
  treats: [
    { icon: <HeartPulse size={32} strokeWidth={1.5} />, label: "Tension, melted", micro: "Tight backs, shoulders, and legs, eased" },
    { icon: <Activity size={32} strokeWidth={1.5} />, label: "Faster recovery", micro: "Bounce back quicker after a workout or long day" },
    { icon: <Gauge size={32} strokeWidth={1.5} />, label: "Your perfect pressure", micro: "Gentle to deep, exactly how you like it" },
    { icon: <Clock size={32} strokeWidth={1.5} />, label: "On your time", micro: "15 to 60 minutes, whenever suits you" },
    { icon: <Music size={32} strokeWidth={1.5} />, label: "Pure calm", micro: "Your music, your moment to switch off" },
  ],

  benefits: [
    { icon: <Clock size={24} strokeWidth={1.5} />, title: "Relief that fits your day", body: "Drop in for 15 minutes or settle in for a full hour." },
    { icon: <Sparkles size={24} strokeWidth={1.5} />, title: "Made to fit you", body: "Adapts to your body so every massage feels just right." },
    { icon: <SlidersHorizontal size={24} strokeWidth={1.5} />, title: "Always in your control", body: "Change the pressure, focus areas, and music anytime." },
    { icon: <Repeat size={24} strokeWidth={1.5} />, title: "Your favorite, remembered", body: "Comes back to your perfect settings on every visit." },
  ],

  treatmentDetails: [
    { label: "Session Length", value: "15 to 60 min" },
    { label: "Clothing", value: "Stay fully clothed" },
    { label: "Downtime", value: "None" },
    { label: "Feel It", value: "Same day" },
    { label: "How Often", value: "As often as you like" },
  ],

  bestFor: [
    "Anyone carrying everyday stress or tension in their back and shoulders",
    "Active people who want to recover faster and feel looser",
    "Busy schedules that need relaxation without the wait",
    "Anyone who loves a consistent massage done exactly their way",
  ],
  notFor: [
    "You are pregnant (we will happily advise at your visit)",
    "You have certain back, spine, or circulation concerns (we check first)",
    "You are recovering from a recent injury or surgery in the area",
    "You are mainly after hands-on areas the table does not reach, like the neck or face",
  ],

  faqs: [
    { q: "What does it feel like?", a: "Like a smooth, full massage that stays perfectly consistent. It eases tension across your back, shoulders, glutes, and legs, and you control the pressure the whole time, so it always feels just right for you." },
    { q: "Do I have to undress?", a: "No. You stay fully clothed in comfortable wear we provide. There are no oils and nothing to clean off, so you can head straight back to your day feeling refreshed." },
    { q: "How long is a session?", a: "Anywhere from 15 to 60 minutes. Pop in for a quick reset or settle in for a longer, deeper recovery session. You decide which areas to focus on and for how long." },
    { q: "Can I make it softer or firmer?", a: "Absolutely. You set your pressure and choose your focus areas before you start, pick your music, and adjust anything as you go until it feels exactly how you want." },
    { q: "Is it safe?", a: "Yes. It is designed with safety in mind and stops instantly whenever you want. And because Dr. Robledo's team checks in with every guest first, you can relax knowing it is a good fit for you." },
  ],

  whyChooseHeading: "Why you'll love Aescape at Rejuvenate & Refine",
  whyChoose: [
    { title: "Relaxation that fits real life.", description: "Pop in for 15 minutes or unwind for an hour, with no appointments to juggle." },
    { title: "Exactly your way, every time.", description: "Your pressure, your areas, your music, saved and ready on every visit." },
    { title: "A first for North Texas.", description: "Be among the first to enjoy it, in a calm, doctor-led setting that always puts your comfort and safety first." },
  ],

  ctaSub: "Treat yourself to relaxation made just for you. Call to book your session.",

  ctaPrimary: getAescapeBookingCta(),
};
