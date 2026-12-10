import { Link, useNavigate } from "react-router-dom";

import { Button } from "@/shared/components/ui/Button";
import { ROUTES } from "@/shared/constants/routes";

export const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-screen items-center justify-center bg-theme-background px-4 py-10">
      <section className="w-full max-w-lg rounded-theme-lg border border-theme-border bg-theme-card p-8 text-center shadow-theme-md sm:p-10">
        <div className="mx-auto mb-6 flex size-24 items-center justify-center rounded-full bg-theme-primary/10">
          <span className="text-4xl font-bold text-theme-primary">404</span>
        </div>

        <h1 className="mb-3 text-2xl font-bold text-theme-text">
          Oops! Page Not Found
        </h1>

        <p className="mb-8 text-sm leading-6 text-theme-text-muted">
          The page you're looking for may have been moved, renamed, or is
          temporarily unavailable. Please check the URL or return to your
          dashboard.
        </p>

        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link to={ROUTES.DASHBOARD}>
            <Button className="w-full sm:w-auto">Go to Dashboard</Button>
          </Link>

          <Button className="w-full sm:w-auto" onClick={() => navigate(-1)}>
            Go Back
          </Button>
        </div>
      </section>
    </main>
  );
};
