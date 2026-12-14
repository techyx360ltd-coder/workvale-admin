import Image from "next/image";
import { Suspense } from "react";
import { AdminSetPasswordForm } from "@/components/admin-set-password-form";

export default function SetPasswordPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-white">
      <Image
        src="/admin-bg.png"
        alt=""
        fill
        priority
        className="animate-fade-in object-cover object-[18%_center] lg:object-center"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-white/55 lg:bg-transparent" />
      <div className="relative z-10 flex min-h-screen w-full items-center justify-center px-5 py-10 sm:px-8 lg:justify-end lg:px-16 xl:px-24">
        <div className="animate-fade-up w-full max-w-[420px] lg:mr-4 xl:mr-12">
          <Suspense
            fallback={
              <p className="text-sm text-muted">Loading invite…</p>
            }
          >
            <AdminSetPasswordForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
