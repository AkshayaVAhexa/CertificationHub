import { Sparkles } from "lucide-react";
import Link from "next/link";
import { CopilotPanel } from "@/components/copilot-panel";
import { RegistrationForm } from "@/components/api-forms";
import { Badge, Button, GlassPanel, SectionHeading } from "@/components/ui";
import { getCertificates, getDriveOptions } from "@/lib/api/operations";
import { getCurrentProfile } from "@/lib/auth";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; certificate?: string }>;
}) {
  const params = await searchParams;
  const [drives, certificates, profile] = await Promise.all([getDriveOptions(), getCertificates(), getCurrentProfile()]);

  return (
    <main className="mx-auto max-w-7xl px-6 py-10 lg:px-10">
      <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <GlassPanel className="p-8">
          <Badge tone="sky">Candidate portal</Badge>
          <SectionHeading
            title="Register for a certification drive"
            description="Capture candidate details once, trigger an auto-acknowledgement, and let the rules engine assess eligibility immediately."
          />
          <div className="mt-8 space-y-5 text-sm leading-7 text-slate-300">
            <p>
              This portal reflects the BRD flow: registration, instant acknowledgement, configurable
              eligibility evaluation, and downstream readiness for results and vouchers.
            </p>
            <div className="grid gap-4">
              {[
                "Auto-acknowledgement within minutes",
                "Tenure, training, attempts, and approvals evaluated",
                "Status lookup available anytime using email or employee ID",
                "Browse official certification pages before finalizing the registration",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-950/30 px-4 py-3">
                  <Sparkles className="size-4 text-sky-300" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
            <Button asChild variant="secondary" className="w-fit">
              <Link href="/certificates">Browse all certificates</Link>
            </Button>
          </div>
        </GlassPanel>

        <GlassPanel className="p-8">
          <RegistrationForm
            drives={drives}
            certificates={certificates}
            defaultExamTrack={params.certificate}
            defaultCandidateName={profile.isLoggedIn ? profile.name : undefined}
            defaultEmail={profile.isLoggedIn ? profile.email : undefined}
          />
        </GlassPanel>
      </div>

      <div className="mt-8">
        <CopilotPanel
          title="Candidate registration assistant"
          description="Use the candidate assistant to understand policy rules, clarify eligibility expectations, or ask for help with STATUS, HELP, and RESCHEDULE style questions."
          placeholder="Ask about registration requirements, tenure rules, or which details to submit."
          mode="candidate"
          context={{
            module: "register",
            availableDrives: drives.map((drive) => drive.name),
            availableCertificates: certificates.map((certificate) => certificate.name),
          }}
          suggestedPrompts={[
            "What documents or details should I keep ready before registering?",
            "Explain the tenure and prior-attempt rules in simple terms.",
            "How do I know if I will need approval after registering?",
          ]}
        />
      </div>
    </main>
  );
}
