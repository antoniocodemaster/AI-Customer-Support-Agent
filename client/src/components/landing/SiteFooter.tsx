import { Link } from "react-router";

export const SiteFooter = () => {
  return (
    <footer className="flex flex-col gap-2 px-6 lg:px-12 2xl:px-20 pt-10 pb-24 text-sm text-slate-500 sm:flex-row sm:justify-between">
      <p>© Acme Gadgets, a fictional store. Support: Mon–Fri, 9 a.m.–6 p.m. ET.</p>
      <div className="flex gap-4">
        <Link to="/chat" className="hover:text-slate-800">
          Full-page chat
        </Link>
        <Link to="/admin" className="hover:text-slate-800">
          Admin panel
        </Link>
      </div>
    </footer>
  );
};
