import SantaPage from "@/components/SantaPage";

export const metadata = {
  title: "Dirty Santa 2026",
  description: "Join our family Dirty Santa. Funny gifts only!",
  openGraph: { title: "Dirty Santa 2026 🤡", description: "Join our family Dirty Santa. Funny gifts only!" },
};
export const viewport = { themeColor: "#123524" };

export default function Page() {
  return <SantaPage />;
}
