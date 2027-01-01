import { redirect } from "next/navigation";
import { hasAdminSession } from "@/lib/demo-auth";
import Dashboard from "@/components/dashboard";
export default async function Home(){if(!(await hasAdminSession()))redirect("/login");return <Dashboard/>;}
