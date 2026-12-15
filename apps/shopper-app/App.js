import React, { useEffect, useState } from 'react'
import { View, Text, ActivityIndicator, StyleSheet, Image, TouchableOpacity } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { api, C } from './src/api'
import { LangProvider, useLang } from './src/i18n'
import Home from './src/screens/Home'
import Order from './src/screens/Order'
import Orders from './src/screens/Orders'

function ShopperApp(){
 const [data,setData]=useState(null),[error,setError]=useState(null),[stack,setStack]=useState([{name:'home'}]);const route=stack[stack.length-1]
 const nav=(name,params={})=>setStack(s=>[...s,{name,...params}]);const back=()=>setStack(s=>s.length>1?s.slice(0,-1):s)
 const reload=()=>{setError(null);api('/api/catalog/bootstrap').then(d=>{setData(d);setError(null)}).catch(e=>setError(e.message))}
 useEffect(()=>{let alive=true;const load=()=>api('/api/catalog/bootstrap').then(d=>{if(alive){setData(d);setError(null)}}).catch(e=>{if(alive)setError(e.message)});load();const t=setInterval(load,2500);return()=>{alive=false;clearInterval(t)}},[])
 const {t}=useLang()
 if(!data && !error)return <View style={s.load}><Image source={require('./assets/logo.png')} style={s.logo} resizeMode="contain"/><ActivityIndicator color={C.green} style={{marginTop:18}}/><Text style={s.sub}>{t('connecting')}</Text></View>
 if(error && !data)return <View style={s.load}><Image source={require('./assets/logo.png')} style={s.logo} resizeMode="contain"/><Text style={{color:C.red,marginTop:18,textAlign:'center'}}>{t('connectError')||'Cannot connect to Uzhavar Pay store. Check your internet and try again.'}</Text><TouchableOpacity style={s.retry} onPress={reload}><Text style={s.retryText}>{t('retry')||'Retry'}</Text></TouchableOpacity></View>
 const props={data,nav,back,route};return <View style={{flex:1,backgroundColor:'#f7faf7'}}><StatusBar style="dark"/>{route.name==='home'&&<Home {...props}/ >}{route.name==='order'&&<Order {...props}/ >}{route.name==='orders'&&<Orders {...props}/ >}</View>
}
export default function App(){return <LangProvider><ShopperApp/></LangProvider>}
const s=StyleSheet.create({load:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'#f7faf7'},logo:{width:240,height:76},sub:{marginTop:10,color:C.grey,fontSize:13},retry:{marginTop:12,backgroundColor:C.greenDk,paddingHorizontal:16,paddingVertical:8,borderRadius:8},retryText:{color:'#fff',fontWeight:'700',fontSize:14}})
