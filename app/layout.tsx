import type {Metadata,Viewport} from "next";
import "./globals.css";
export const metadata:Metadata={title:"FRWhatsApp",description:"Private messaging workspace connected through GREEN-API.",applicationName:"FRWhatsApp",manifest:"/manifest.webmanifest"};
export const viewport:Viewport={themeColor:"#000000",width:"device-width",initialScale:1};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
