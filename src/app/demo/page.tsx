import { notFound } from "next/navigation";
import { MealDemo } from "@/features/meal-demo/meal-demo";
export default function DemoPage() {
  if (process.env.NEXT_PUBLIC_APP_ENV !== "local") notFound();
  return <MealDemo />;
}
