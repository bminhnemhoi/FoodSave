import { SavedMealFrame } from "@/components/brand/saved-meal-frame";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <SavedMealFrame section="legal">
      <main id="noi-dung" tabIndex={-1} className="mx-auto w-full max-w-[920px] flex-1 px-5 py-12 sm:px-8">
        <article className="flex flex-col gap-4 border border-t-4 border-[#E4DEC9] border-t-[#0E5B60] bg-white p-7 leading-7 shadow-sm sm:p-10 [&_h1]:text-3xl [&_h1]:font-extrabold [&_h1]:text-[#054447] [&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-[#0E5B60]">
          {children}
        </article>
      </main>
    </SavedMealFrame>
  );
}
