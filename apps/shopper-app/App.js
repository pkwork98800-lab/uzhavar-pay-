import React, { useEffect, useState } from 'react'
import { View, Text, ActivityIndicator, StyleSheet, Image } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { api, C } from './src/api'
import { LangProvider, useLang } from './src/i18n'
import Home from './src/screens/Home'
import Order from './src/screens/Order'
import Orders from './src/screens/Orders'

function ShopperApp(){
 const [data,setData]=useState(null),[stack,setStack]=useState([{name:'home'}]);const route=stack[stack.length-1]
 const nav=(name,params={})=>setStack(s=>[...s,{name,...params}]);const back=()=>setStack(s=>s.length>1?s.slice(0,-1):s)
 useEffect(()=>{let alive=true;const load=()=>api('/api/bootstrap').then(d=>{if(alive)setData(d)}).catch(()=>{});load();const t=setInterval(load,2500);return()=>{alive=false;clearInterval(t)}},[])
 const {t}=useLang()
 if(!data)return <View style={s.load}><Image source={require('./assets/logo.png')} style={s.logo} resizeMode="contain"/><ActivityIndicator color={C.green} style={{marginTop:18}}/><Text style={s.sub}>{t('connecting')}</Text></View>
 const props={data,nav,back,route};return <View style={{flex:1,backgroundColor:'#f7faf7'}}><StatusBar style="dark"/>{route.name==='home'&&<Home {...props}/ >}{route.name==='order'&&<Order {...props}/ >}{route.name==='orders'&&<Orders {...props}/ >}</View>
}
export default function App(){return <LangProvider><ShopperApp/></LangProvider>}
const s=StyleSheet.create({load:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'#f7faf7'},logo:{width:240,height:76},sub:{marginTop:10,color:C.grey,fontSize:13}})
