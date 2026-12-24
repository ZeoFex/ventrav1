import { ReportsOverviewView } from "@/app/components/dashboard/reports/reports-overview-view";

export const metadata = {
    title: "Reports | VentraPOS",
    description: "Sales, stock, expenses and profit reports for your shop.",
};

export default function ReportsPage() {
    return <ReportsOverviewView />;
}
