import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={title:"BhairavMati Analytics | Agent Management",description:"Manage agents, site areas and property listings."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
