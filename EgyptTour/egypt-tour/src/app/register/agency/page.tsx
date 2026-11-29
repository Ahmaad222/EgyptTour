import { Header } from "@/components/header";
import { AgencyRegisterForm } from "@/components/agency-register-form";
export default function AgencyRegisterPage(){return <><Header/><main className="page-shell"><p className="eyebrow">FOR EGYPTIAN TRAVEL BUSINESSES</p><h1 className="page-title">Bring your journeys to more people.</h1><p className="page-intro">Your agency will be reviewed by the platform team before its guides and trips appear publicly.</p><div style={{maxWidth:640}}><AgencyRegisterForm/></div></main></>;}
