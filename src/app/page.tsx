import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { HomeCommunityHub } from '@/components/home/HomeCommunityHub';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#07090E] text-gt-text flex flex-col font-sans selection:bg-gt-cyan selection:text-black">
      <Navbar />
      <main className="flex-1">
        <HomeCommunityHub />
      </main>
      <Footer />
    </div>
  );
}
