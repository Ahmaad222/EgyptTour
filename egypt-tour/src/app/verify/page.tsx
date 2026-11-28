import { Header } from "@/components/header";
import { VerifyForm } from "@/components/verify-form";
export const instant = false;
export default async function VerifyPage({searchParams}:{searchParams:Promise<{token?:string}>}){const {token}=await searchParams;return <><Header/><main className="page-shell"><p className="eyebrow">EMAIL VERIFICATION</p><h1 className="page-title">Verify your account</h1><VerifyForm token={token}/></main></>;}
