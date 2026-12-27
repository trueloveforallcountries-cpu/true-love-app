import React,{useEffect,useState} from "react";
import {BrowserRouter,Route as RouterRoute,Routes as RouterRoutes} from "react-router-dom";
import {LayoutDashboardIcon,UsersIcon,HeartIcon} from "lucide-react";
import {session} from "../auth";
import {Nav} from "./components/Nav";
import {Toaster} from "./components/Toast";
import {ProfileMenu} from "./components/ProfileMenu";
import Home from "./pages/Home";import Registrations from "./pages/Registrations";import Registration from "./pages/Registration";import RegistrationForm from "./pages/RegistrationForm";import Members from "./pages/Members";import Matches from "./pages/Matches";import Payment from "./pages/Payment";import Chat from "./pages/Chat";import Profile from "./pages/Profile";
const OWNER_EMAIL="trueloveforallcountries@gmail.com";
export default function App(){
 const [isOwner,setIsOwner]=useState(false);
 useEffect(()=>{session.get().then(user=>setIsOwner(user?.email.toLowerCase()===OWNER_EMAIL));},[]);
 const items=[{href:"/",label:"Home",icon:<LayoutDashboardIcon/>},...(isOwner?[{href:"/registrations",label:"Registrations",icon:<UsersIcon/>}]:[]),{href:"/members",label:"Members",icon:<UsersIcon/>},{href:"/matches",label:"Matches",icon:<HeartIcon/>}];
 return <BrowserRouter><Nav layout="top" items={items}/><div data-slot="content" className="md:bg-sheet md:shadow-[var(--shadow-content)] md:rounded-content md:m-[var(--content-inset)] md:mt-[var(--content-inset-top)] md:min-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-4rem-var(--content-inset)-var(--content-inset-top))]"><main className="mx-auto max-w-content space-y-4 px-4 pt-6 pb-8 md:space-y-6"><RouterRoutes><RouterRoute path="/" element={<Home/>}/><RouterRoute path="/registrations" element={<Registrations/>}/><RouterRoute path="/registrations/:id" element={<Registration/>}/><RouterRoute path="/registrations/new" element={<Registrations/>}/><RouterRoute path="/registrations/:id/edit" element={<Registration/>}/><RouterRoute path="/members" element={<Members/>}/><RouterRoute path="/matches" element={<Matches/>}/><RouterRoute path="/profile" element={<Profile/>}/><RouterRoute path="/payment" element={<Payment/>}/><RouterRoute path="/matches/:id/pay" element={<Payment/>}/><RouterRoute path="/matches/:id/chat" element={<Chat/>}/><RouterRoute path="*" element={<p className="py-16 text-center text-sm text-secondary">This page does not exist. <a className="text-accent-ink underline" href="/">Back to home</a></p>}/></RouterRoutes></main></div><RouterRoutes><RouterRoute path="/registrations/new" element={<RegistrationForm/>}/><RouterRoute path="/registrations/:id/edit" element={<RegistrationForm/>}/><RouterRoute path="*" element={null}/></RouterRoutes><Toaster/><ProfileMenu/></BrowserRouter>;
}