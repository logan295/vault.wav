'use client';
import {Children,cloneElement,isValidElement,useState,type ReactNode} from 'react';
import './lighting-optics.css';
import {LightingOpticGlyph} from './lighting-optic-glyph';
function schematics(node:ReactNode):ReactNode{return Children.map(node,child=>{if(!isValidElement<{children?:ReactNode;className?:string}>(child))return child;if(child.type==='button'&&typeof child.props.children==='string')return cloneElement(child,{className:`${child.props.className||''} desk-optic-card`},<><LightingOpticGlyph name={child.props.children}/><span>{child.props.children}</span></>);return child.props.children?cloneElement(child,{},schematics(child.props.children)):child;});}
export function LightingOpticsPanel({patterns,children}:{patterns:ReactNode;children:ReactNode}){
 const [page,setPage]=useState('patterns');
 return <div className="lighting-optics-panel" data-page={page}><div className="optics-page-tabs" role="group" aria-label="Optics pages"><button className="desk-pad" aria-pressed={page==='patterns'} onClick={()=>setPage('patterns')}>Beam patterns</button><button className="desk-pad" aria-pressed={page==='adjustments'} onClick={()=>setPage('adjustments')}>Focus & smoke</button></div><div className="optics-patterns">{schematics(patterns)}</div><div className="optics-adjustments desk-show-actions">{children}</div></div>;
}
