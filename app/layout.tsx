import type {Metadata,Viewport} from "next";
import "./globals.css";
export const metadata:Metadata={title:"FRWhatsApp — Messages",description:"A focused workspace for managing WhatsApp conversations.",applicationName:"FRWhatsApp",manifest:"/manifest.webmanifest",icons:{icon:[{url:"/frwhatsapp-icon.png",sizes:"1024x1024",type:"image/png"}],apple:[{url:"/frwhatsapp-icon.png",sizes:"1024x1024",type:"image/png"}]}};
export const viewport:Viewport={themeColor:"#111b21",width:"device-width",initialScale:1};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" className="bg-background"><body>{children}</body></html>;}
