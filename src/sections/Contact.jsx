import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, ArrowUpRight, ChevronDown, Clock, LoaderCircle, Mail, MapPin, Phone, RotateCcw } from "lucide-react";
import Button from "../components/Button";
import SectionHeading from "../components/SectionHeading";
import SocialLinks from "../components/SocialLinks";
import Reveal, { EASE } from "../components/Reveal";
import { WhatsApp } from "../components/BrandIcons";
import { useContent } from "../context/ContentContext";
import { submitWebsiteLead } from "../services/cmsApi";
import { cn } from "../utils/cn";

const FIELDS = ["name", "email", "phone", "company", "service", "details"];
const EMPTY = { name: "", email: "", phone: "", company: "", service: "", details: "" };
const MIN_DETAILS = 20;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const validators = {
  name: (value) => (value.trim().length >= 2 ? "" : "Please enter your full name."),
  email: (value) => {
    if (!value.trim()) return "Please enter your email address.";
    return EMAIL_PATTERN.test(value.trim()) ? "" : "Please enter a valid email address, like name@company.com.";
  },
  phone: (value) => {
    const compact = value.replace(/[\s()-]/g, "");
    if (!compact) return "Please enter your phone number.";
    return /^\+?\d{10,15}$/.test(compact) ? "" : "Enter 10–15 digits. You can start with +.";
  },
  company: () => "",
  service: (value) => (value ? "" : "Please choose the service you're interested in."),
  details: (value) => {
    const length = value.trim().length;
    if (length === 0) return "Tell us a little about your project.";
    return length >= MIN_DETAILS ? "" : `Please add a bit more detail (${MIN_DETAILS - length} more characters).`;
  },
};

const inputBase =
  "w-full rounded-xl border bg-mist/70 px-4 text-[15px] text-ink placeholder:text-muted/80 transition-[border-color,background-color,box-shadow] duration-200 focus:bg-paper focus:outline-none focus-visible:outline-none";
const inputState = (hasError) =>
  hasError
    ? "border-red-500 focus:shadow-[0_0_0_4px_rgba(239,68,68,0.15)]"
    : "border-line hover:border-ink/25 focus:border-ink focus:shadow-[0_0_0_4px_rgba(37,99,235,0.18)]";

function Field({ id, label, required, error, className, children }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 flex items-baseline gap-1 font-sub text-sm font-semibold text-ink">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-[#2563EB]">
            *
          </span>
        ) : (
          <span className="font-normal text-muted">(optional)</span>
        )}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-2 flex items-start gap-1.5 text-sm text-red-600">
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

function ContactInfo() {
  const { settings, emailUrl, phoneUrl } = useContent();
  const rows = [
    { icon: Mail, label: "Email", value: settings.email, href: emailUrl },
    { icon: Phone, label: "Phone", value: settings.phone, href: phoneUrl },
    { icon: MapPin, label: "Studio", value: settings.address },
    { icon: Clock, label: "Hours", value: settings.hours },
  ];

  return (
    <Reveal className="mt-6">
      <ul className="grid divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] sm:grid-cols-2 sm:divide-y-0">
        {rows.map(({ icon: Icon, label, value, href }, index) => {
          const content = (
            <>
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-spark-2">
                <Icon aria-hidden="true" className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs text-white/55">{label}</span>
                <span className="block text-sm font-medium break-words text-white">{value}</span>
              </span>
            </>
          );
          return (
            <li
              key={label}
              className={cn(
                index % 2 === 1 && "sm:border-l sm:border-white/10",
                index >= 2 && "sm:border-t sm:border-white/10",
              )}
            >
              {href ? (
                <a href={href} className="flex h-full items-center gap-3 p-3.5 transition-colors hover:bg-white/[0.04]">
                  {content}
                </a>
              ) : (
                <div className="flex h-full items-center gap-3 p-3.5">{content}</div>
              )}
            </li>
          );
        })}
      </ul>

      <SocialLinks theme="dark" className="mt-5" />
    </Reveal>
  );
}

export default function Contact() {
  const { services, settings, phoneUrl, whatsappUrl } = useContent();
  const serviceOptions = [
    ...services.map((service) => ({ value: service.slug, label: service.title })),
    { value: "other", label: "Other" },
  ];
  const isServiceOption = (value) => serviceOptions.some((option) => option.value === value);

  const [searchParams] = useSearchParams();
  const preselected = searchParams.get("service");

  const [values, setValues] = useState(() => ({
    ...EMPTY,
    service: isServiceOption(preselected) ? preselected : "",
  }));
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState("idle"); // idle | submitting | success | error
  const [submitError, setSubmitError] = useState("");
  const [submittedName, setSubmittedName] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const submittingRef = useRef(false);
  const fieldRefs = useRef({});
  const successRef = useRef(null);

  // ?service=slug (from a service page CTA) preselects the dropdown once services finish syncing.
  useEffect(() => {
    if (!isServiceOption(preselected)) return;
    setValues((current) => ({ ...current, service: preselected }));
    setErrors((current) => ({ ...current, service: "" }));
  }, [preselected, services.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    if (touched[name]) setErrors((current) => ({ ...current, [name]: validators[name](value) }));
  };

  const handleBlur = (event) => {
    const { name, value } = event.target;
    setTouched((current) => ({ ...current, [name]: true }));
    setErrors((current) => ({ ...current, [name]: validators[name](value) }));
  };

  const fieldProps = (name) => ({
    id: `contact-${name}`,
    name,
    value: values[name],
    onChange: handleChange,
    onBlur: handleBlur,
    ref: (el) => {
      fieldRefs.current[name] = el;
    },
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `contact-${name}-error` : undefined,
  });

  const submit = async (event) => {
    event?.preventDefault();
    if (status === "submitting" || submittingRef.current) return;

    const nextErrors = Object.fromEntries(FIELDS.map((field) => [field, validators[field](values[field])]));
    setErrors(nextErrors);
    setTouched(Object.fromEntries(FIELDS.map((field) => [field, true])));

    const firstInvalid = FIELDS.find((field) => nextErrors[field]);
    if (firstInvalid) {
      fieldRefs.current[firstInvalid]?.focus();
      return;
    }

    setSubmittedName(values.name.trim().split(" ")[0]);

    // Bots fill hidden fields; pretend it worked without sending anything.
    if (honeypot) {
      setStatus("success");
      return;
    }

    submittingRef.current = true;
    setStatus("submitting");
    setSubmitError("");
    const serviceLabel = serviceOptions.find((option) => option.value === values.service)?.label ?? values.service;
    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      company: values.company.trim(),
      service: serviceLabel,
      serviceSlug: values.service,
      details: values.details.trim(),
      formName: "Website Contact Form",
      pageUrl: typeof window !== "undefined" ? window.location.href : "",
      source: `${settings.name} website`,
      submittedAt: new Date().toISOString(),
    };

    try {
      const saved = await submitWebsiteLead(payload);
      if (!saved?.success || !saved?.leadId) {
        throw new Error("Could not save your enquiry.");
      }

      if (settings.formEndpoint) {
        fetch(settings.formEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(settings.formAccessKey ? { access_key: settings.formAccessKey, ...payload } : payload),
        }).catch(() => {});
      }
      setStatus("success");
    } catch (err) {
      setSubmitError(err?.message || "We couldn't send your message just now. Please try again, or reach us on WhatsApp.");
      setStatus("error");
    } finally {
      submittingRef.current = false;
    }
  };

  const reset = () => {
    setValues({ ...EMPTY, service: values.service });
    setErrors({});
    setTouched({});
    setStatus("idle");
  };

  const detailsLength = values.details.trim().length;

  return (
    <section id="contact" aria-labelledby="contact-title" className="grain relative overflow-hidden bg-ink py-14 md:py-20 lg:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-40 size-[520px] rounded-full bg-spark/20 blur-3xl" />

      <div className="container-x relative grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="min-w-0 lg:col-span-5">
          <SectionHeading
            id="contact-title"
            theme="dark"
            eyebrow="Free Consultation"
            title={
              <>
                Your Next Customer Is Out There.{" "}
                <span className="text-gradient-spark">Ready to Grow Your Business?</span>
              </>
            }
            description="Let's make sure they find you. Whether you need more leads, better ads, or a stronger online presence, we're ready to help with digital marketing packages in Chennai and affordable digital marketing packages for small business."
          />
          <Reveal className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <Button
              href={phoneUrl}
              size="md"
              icon={Phone}
              className="h-auto min-h-12 w-full px-5 py-3 text-center whitespace-normal sm:w-auto"
            >
              Call Now: Free Digital Marketing Consultation
            </Button>
            <Button
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              size="md"
              variant="outline-light"
              className="w-full sm:w-auto"
            >
              <WhatsApp size={18} />
              WhatsApp Us
            </Button>
          </Reveal>
          <ContactInfo />
        </div>

        <Reveal className="min-w-0 lg:col-span-7" delay={0.1}>
          <div data-hide-whatsapp className="rounded-2xl bg-paper p-5 shadow-lift sm:rounded-3xl sm:p-8">
            <AnimatePresence mode="wait" initial={false}>
              {status === "success" ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="flex min-h-[540px] flex-col items-center justify-center text-center"
                >
                  <svg viewBox="0 0 80 80" className="size-20" aria-hidden="true">
                    <circle cx="40" cy="40" r="36" fill="var(--color-spark)" fillOpacity="0.12" />
                    <motion.circle
                      cx="40"
                      cy="40"
                      r="36"
                      fill="none"
                      stroke="var(--color-spark)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.6, ease: EASE }}
                    />
                    <motion.path
                      d="M25 41 L35 51 L56 30"
                      fill="none"
                      stroke="var(--color-ink)"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.45, ease: EASE, delay: 0.45 }}
                    />
                  </svg>
                  <h3 ref={successRef} tabIndex={-1} className="mt-8 text-h3 text-balance focus:outline-none sm:text-3xl">
                    Thanks{submittedName ? `, ${submittedName}` : ""}! Your message is on its way.
                  </h3>
                  <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
                    We&apos;ll review your project and get back to you within one business day. Need us sooner? Message us on
                    WhatsApp.
                  </p>
                  {!settings.formEndpoint && (
                    <p className="mt-4 rounded-full bg-mist px-4 py-1.5 text-sm text-muted">
                      Demo mode: nothing was sent. Add VITE_FORM_ENDPOINT to go live.
                    </p>
                  )}
                  <Button variant="dark" icon={RotateCcw} className="mt-8" onClick={reset}>
                    Send another
                  </Button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  noValidate
                  onSubmit={submit}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  aria-labelledby="contact-form-title"
                  className="grid gap-4 sm:grid-cols-2"
                >
                  <div className="sm:col-span-2">
                    <h3 id="contact-form-title" className="text-h3">
                      Tell us about your project
                    </h3>
                    <p className="mt-1 text-sm text-muted">Fields marked * are required.</p>
                  </div>

                  <Field id="contact-name" label="Full Name" required error={errors.name}>
                    <input
                      {...fieldProps("name")}
                      type="text"
                      autoComplete="name"
                      placeholder="Jane Doe"
                      required
                      className={cn(inputBase, inputState(errors.name), "h-11")}
                    />
                  </Field>

                  <Field id="contact-email" label="Email" required error={errors.email}>
                    <input
                      {...fieldProps("email")}
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="jane@company.com"
                      required
                      className={cn(inputBase, inputState(errors.email), "h-11")}
                    />
                  </Field>

                  <Field id="contact-phone" label="Phone" required error={errors.phone}>
                    <input
                      {...fieldProps("phone")}
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="+91 98765 43210"
                      required
                      className={cn(inputBase, inputState(errors.phone), "h-11")}
                    />
                  </Field>

                  <Field id="contact-company" label="Company Name" error={errors.company}>
                    <input
                      {...fieldProps("company")}
                      type="text"
                      autoComplete="organization"
                      placeholder="Your company"
                      className={cn(inputBase, inputState(false), "h-11")}
                    />
                  </Field>

                  <Field id="contact-service" label="Interested Service" required error={errors.service} className="sm:col-span-2">
                    <div className="relative">
                      <select
                        {...fieldProps("service")}
                        required
                        className={cn(
                          inputBase,
                          inputState(errors.service),
                          "h-11 cursor-pointer appearance-none pr-11",
                          !values.service && "text-muted",
                        )}
                      >
                        <option value="" disabled>
                          Select a service
                        </option>
                        {serviceOptions.map((option) => (
                          <option key={option.value} value={option.value} className="text-ink">
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted" />
                    </div>
                  </Field>

                  <Field id="contact-details" label="Project Details" required error={errors.details} className="sm:col-span-2">
                    <textarea
                      {...fieldProps("details")}
                      rows={4}
                      required
                      minLength={MIN_DETAILS}
                      placeholder="What are you looking to achieve? Share goals, timelines and budget if you can."
                      className={cn(inputBase, inputState(errors.details), "min-h-28 resize-y py-3 leading-relaxed")}
                    />
                    <p aria-hidden="true" className={cn("mt-2 text-right text-sm tabular-nums", detailsLength >= MIN_DETAILS ? "text-muted" : "text-muted/80")}>
                      {detailsLength}/{MIN_DETAILS}+ characters
                    </p>
                  </Field>

                  {/* Honeypot: hidden from people, tempting to bots */}
                  <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                    <label htmlFor="contact-website">Website</label>
                    <input
                      id="contact-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(event) => setHoneypot(event.target.value)}
                    />
                  </div>

                  <AnimatePresence>
                    {status === "error" && (
                      <motion.div
                        key="error"
                        role="alert"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span className="flex items-start gap-2">
                          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                          {submitError || "We couldn't send your message just now. Please try again, or reach us on WhatsApp."}
                        </span>
                        <button
                          type="button"
                          onClick={() => submit()}
                          className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full bg-red-600 px-4 font-semibold text-white transition-colors hover:bg-red-700 sm:self-auto"
                        >
                          <RotateCcw aria-hidden="true" className="size-4" /> Retry
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-muted">We reply within one business day. No spam, ever.</p>
                    <Button
                      type="submit"
                      size="lg"
                      icon={status === "submitting" ? undefined : ArrowUpRight}
                      disabled={status === "submitting"}
                      aria-busy={status === "submitting"}
                      className="w-full sm:w-auto"
                    >
                      {status === "submitting" ? (
                        <>
                          <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
                          Sending…
                        </>
                      ) : (
                        "Start Your Project"
                      )}
                    </Button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
