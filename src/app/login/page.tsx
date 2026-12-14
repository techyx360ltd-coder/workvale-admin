import Image from "next/image";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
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

      {/* Light wash on small screens only — desktop right side is already open for the form */}
      <div className="absolute inset-0 bg-white/55 lg:bg-transparent" />

      <div className="relative z-10 flex min-h-screen w-full items-center justify-center px-5 py-10 sm:px-8 lg:justify-end lg:px-16 xl:px-24">
        <div className="animate-fade-up w-full max-w-[420px] lg:mr-4 xl:mr-12">
          <div className="mb-6 flex justify-center lg:hidden">
            <Image
              src="/workvale-logo.png"
              alt="WorkVale"
              width={168}
              height={44}
              priority
              className="h-10 w-auto object-contain"
            />
          </div>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
