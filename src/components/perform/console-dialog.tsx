"use client";
import {useEffect,useId,useRef} from "react";
import {createPortal} from "react-dom";
import {X} from "lucide-react";
export function ConsoleDialog({open,onClose,title,subtitle,children,footer}:{open:boolean;onClose:()=>void;title:string;subtitle?:string;children:React.ReactNode;footer?:React.ReactNode}){
 const ref=useRef<HTMLDialogElement>(null),id=useId();
 useEffect(()=>{const node=ref.current;if(open&&node&&!node.open)node.showModal();return()=>{if(node?.open)node.close();};},[open]);
 if(!open)return null;
 return createPortal(<dialog ref={ref} className="console-dialog" aria-labelledby={id} onClose={onClose} onCancel={event=>{event.preventDefault();onClose();}} onPointerDown={event=>{if(event.target!==event.currentTarget)return;const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)onClose();}}><header><div>{subtitle&&<small>{subtitle}</small>}<h2 id={id}>{title}</h2></div><button type="button" aria-label={`Close ${title}`} onClick={onClose} autoFocus><X size={18}/><span>Close</span></button></header><div className="console-dialog-body">{children}</div>{footer&&<footer>{footer}</footer>}</dialog>,document.body);
}
