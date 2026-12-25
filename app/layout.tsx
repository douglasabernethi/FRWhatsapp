import type {Metadata,Viewport} from "next";
import "./globals.css";
export const metadata:Metadata={title:"FRWhatsApp",description:"Private messaging workspace connected through GREEN-API.",applicationName:"FRWhatsApp",manifest:"/manifest.webmanifest",icons:{icon:[{url:"https://cdn.phototourl.com/anon/2026-12-25-05cda50e-c302-4897-93da-cce48c45289a.png",sizes:"512x512",type:"image/png"}],apple:[{url:"https://cdn.phototourl.com/anon/2026-12-25-05cda50e-c302-4897-93da-cce48c45289a.png",sizes:"512x512",type:"image/png"}]}};
export const viewport:Viewport={themeColor:"#000000",width:"device-width",initialScale:1};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
