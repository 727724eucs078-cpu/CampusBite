import React, { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView, View, Text, TextInput, ScrollView, TouchableOpacity,
  StyleSheet, StatusBar, useWindowDimensions, Alert, ActivityIndicator, Platform
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API = process.env.EXPO_PUBLIC_API_URL || "";
const DEMO_MENU = [
  { _id:"demo1", name:"Masala Dosa", category:"Breakfast", price:50, emoji:"🥞", description:"Crispy dosa with chutney and sambar", popular:true },
  { _id:"demo2", name:"Idli & Sambar", category:"Breakfast", price:35, emoji:"🍽️", description:"Soft idlis served with fresh sambar", popular:false },
  { _id:"demo3", name:"Veg Fried Rice", category:"Lunch", price:80, emoji:"🍚", description:"Rice tossed with fresh vegetables", popular:true },
  { _id:"demo4", name:"South Indian Meals", category:"Lunch", price:100, emoji:"🍛", description:"A wholesome traditional meal", popular:true },
  { _id:"demo5", name:"Veg Burger", category:"Snacks", price:70, emoji:"🍔", description:"Crispy patty with fresh vegetables", popular:false },
  { _id:"demo6", name:"Cheese Sandwich", category:"Snacks", price:55, emoji:"🥪", description:"Toasted sandwich with melted cheese", popular:false },
  { _id:"demo7", name:"Fresh Lime Juice", category:"Drinks", price:30, emoji:"🍋", description:"Refreshing lime drink", popular:false },
  { _id:"demo8", name:"Cold Coffee", category:"Drinks", price:60, emoji:"🥤", description:"Chilled creamy coffee", popular:true }
];
const CATEGORIES = ["All","Breakfast","Lunch","Snacks","Drinks"];
const money = n => `₹${n}`;

async function request(path, options = {}, token = null) {
  if (!API) throw new Error("API URL is not configured");
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type":"application/json",
      ...(token ? { Authorization:`Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
}

export default function App() {
  const { width } = useWindowDimensions();
  const [tab,setTab] = useState("Home");
  const [category,setCategory] = useState("All");
  const [search,setSearch] = useState("");
  const [menu,setMenu] = useState(DEMO_MENU);
  const [cart,setCart] = useState([]);
  const [orders,setOrders] = useState([]);
  const [token,setToken] = useState(null);
  const [user,setUser] = useState(null);
  const [authMode,setAuthMode] = useState("login");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [fullName,setFullName] = useState("");
  const [studentId,setStudentId] = useState("");
  const [note,setNote] = useState("");
  const [busy,setBusy] = useState(false);
  const [online,setOnline] = useState(false);
  const [adminOrders,setAdminOrders] = useState([]);

  const columns = width >= 700 ? 3 : 2;
  const cardWidth = (width - 36 - (columns - 1) * 12) / columns;
  const itemCount = cart.reduce((s,x)=>s+x.qty,0);
  const subtotal = cart.reduce((s,x)=>s+x.price*x.qty,0);
  const fee = cart.length ? 5 : 0;
  const total = subtotal + fee;

  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;

    const ensureTag = (selector, create) => {
      if (!document.head.querySelector(selector)) {
        document.head.appendChild(create());
      }
    };

    ensureTag('link[rel="manifest"]', () => {
      const el = document.createElement("link");
      el.rel = "manifest";
      el.href = "/manifest.json";
      return el;
    });
    ensureTag('meta[name="theme-color"]', () => {
      const el = document.createElement("meta");
      el.name = "theme-color";
      el.content = "#E96732";
      return el;
    });
    ensureTag('meta[name="apple-mobile-web-app-capable"]', () => {
      const el = document.createElement("meta");
      el.name = "apple-mobile-web-app-capable";
      el.content = "yes";
      return el;
    });
    ensureTag('link[rel="apple-touch-icon"]', () => {
      const el = document.createElement("link");
      el.rel = "apple-touch-icon";
      el.href = "/icons/icon-192.png";
      return el;
    });

    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem("campusbite_session");
      if (saved) {
        const session = JSON.parse(saved);
        setToken(session.token); setUser(session.user);
      }
      try {
        const foods = await request("/foods");
        setMenu(foods); setOnline(true);
      } catch { setOnline(false); }
    })();
  }, []);

  useEffect(() => {
    if (!token) return;
    request("/orders/my", {}, token).then(setOrders).catch(()=>{});
  }, [token]);

  const filtered = useMemo(() => menu.filter(x =>
    (category === "All" || x.category === category) &&
    `${x.name} ${x.description || ""}`.toLowerCase().includes(search.toLowerCase())
  ),[menu,category,search]);

  function add(food) {
    setCart(old => {
      const found = old.find(x=>x._id===food._id);
      return found ? old.map(x=>x._id===food._id?{...x,qty:x.qty+1}:x) : [...old,{...food,qty:1}];
    });
  }
  function qty(id,delta) {
    setCart(old=>old.map(x=>x._id===id?{...x,qty:x.qty+delta}:x).filter(x=>x.qty>0));
  }

  async function authenticate() {
    if (!email.trim() || !password) return Alert.alert("Missing details","Enter your email and password.");
    if (authMode==="register" && !fullName.trim()) return Alert.alert("Missing name","Enter your name.");
    setBusy(true);
    try {
      const data = await request(`/auth/${authMode}`, {
        method:"POST",
        body:JSON.stringify(authMode==="login"?{email,password}:{name:fullName,email,password,studentId})
      });
      setToken(data.token); setUser(data.user);
      await AsyncStorage.setItem("campusbite_session",JSON.stringify(data));
      Alert.alert("Welcome",`Signed in as ${data.user.name}`);
    } catch (e) {
      Alert.alert("Account", API ? e.message : "Set EXPO_PUBLIC_API_URL and start the backend to use accounts. Demo browsing is available without it.");
    } finally { setBusy(false); }
  }

  async function checkout() {
    if (!cart.length) return;
    if (!token || !online) {
      const demo = { _id:`DEMO-${Date.now()}`, items:cart.map(x=>({...x})), total, status:"Demo order", createdAt:new Date().toISOString() };
      setOrders(old=>[demo,...old]); setCart([]); setTab("Orders");
      Alert.alert("Demo order saved","For persistent orders, connect the backend and sign in.");
      return;
    }
    setBusy(true);
    try {
      const order = await request("/orders",{method:"POST",body:JSON.stringify({items:cart.map(x=>({foodId:x._id,qty:x.qty})),note})},token);
      setOrders(old=>[order,...old]); setCart([]); setNote(""); setTab("Orders");
      Alert.alert("Order placed",`Order total: ${money(order.total)}`);
    } catch(e) { Alert.alert("Could not place order",e.message); }
    finally { setBusy(false); }
  }

  async function loadAdminOrders() {
    try { setAdminOrders(await request("/orders",{},token)); }
    catch(e) { Alert.alert("Admin",e.message); }
  }
  async function updateStatus(id,status) {
    try {
      const updated = await request(`/orders/${id}/status`,{method:"PATCH",body:JSON.stringify({status})},token);
      setAdminOrders(old=>old.map(x=>x._id===id?updated:x));
    } catch(e) { Alert.alert("Update failed",e.message); }
  }

  function signOut() {
    setToken(null); setUser(null); AsyncStorage.removeItem("campusbite_session");
    setTab("Home"); setAdminOrders([]);
  }

  const Header = () => <View style={s.header}>
    <View><Text style={s.brand}>CampusBite 🍴</Text><Text style={s.tagline}>Good food. Less waiting.</Text></View>
    <TouchableOpacity style={s.avatar} onPress={()=>setTab("Profile")}><Text style={s.avatarText}>{(user?.name || "S")[0].toUpperCase()}</Text></TouchableOpacity>
  </View>;

  const FoodCard = ({item}) => {
    const count = cart.find(x=>x._id===item._id)?.qty || 0;
    return <View style={[s.foodCard,{width:cardWidth}]}>
      <View style={s.foodArt}><Text style={s.foodEmoji}>{item.emoji || "🍽️"}</Text>{item.popular?<Text style={s.popular}>POPULAR</Text>:null}</View>
      <Text style={s.foodName}>{item.name}</Text>
      <Text style={s.foodDesc} numberOfLines={2}>{item.description}</Text>
      <View style={s.foodBottom}><Text style={s.price}>{money(item.price)}</Text>
        <TouchableOpacity style={s.addBtn} onPress={()=>add(item)}><Text style={s.addText}>{count?`ADD (${count})`:"+ ADD"}</Text></TouchableOpacity>
      </View>
    </View>;
  };

  function Home() { return <>
    <View style={s.hero}><Text style={s.eyebrow}>YOUR CAMPUS, YOUR CANTEEN</Text><Text style={s.heroTitle}>What are you craving today?</Text><Text style={s.heroSub}>Order ahead and skip the queue.</Text></View>
    <TextInput value={search} onChangeText={setSearch} placeholder="Search dosa, rice, snacks..." placeholderTextColor="#9A938D" style={s.search}/>
    <Text style={s.section}>Categories</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.pills}>
      {CATEGORIES.map(c=><TouchableOpacity key={c} onPress={()=>setCategory(c)} style={[s.pill,category===c&&s.pillActive]}><Text style={[s.pillText,category===c&&s.pillTextActive]}>{c}</Text></TouchableOpacity>)}
    </ScrollView>
    <View style={s.sectionHead}><Text style={s.section}>Today's menu</Text><Text style={s.muted}>{filtered.length} items</Text></View>
    <View style={s.grid}>{filtered.map(item=><FoodCard key={item._id} item={item}/>)}</View>
    {!filtered.length?<Text style={s.muted}>No matching food items.</Text>:null}
  </>; }

  function Cart() { return <>
    <Text style={s.pageTitle}>Your cart</Text><Text style={s.pageSub}>Review your items before checkout.</Text>
    {!cart.length?<Empty emoji="🛒" title="Your cart is empty" message="Explore the menu and add something tasty." action="Browse menu" onPress={()=>setTab("Home")}/>:<>
      {cart.map(item=><View style={s.cartRow} key={item._id}><View style={s.cartEmoji}><Text style={{fontSize:28}}>{item.emoji}</Text></View><View style={{flex:1,marginLeft:12}}><Text style={s.foodName}>{item.name}</Text><Text style={s.muted}>{money(item.price)} each</Text><Text style={s.price}>{money(item.price*item.qty)}</Text></View><View style={s.qty}><TouchableOpacity onPress={()=>qty(item._id,-1)} style={s.qtyBtn}><Text style={s.qtyText}>−</Text></TouchableOpacity><Text style={s.qtyValue}>{item.qty}</Text><TouchableOpacity onPress={()=>qty(item._id,1)} style={s.qtyBtn}><Text style={s.qtyText}>+</Text></TouchableOpacity></View></View>)}
      <Text style={s.label}>Special instructions (optional)</Text><TextInput value={note} onChangeText={setNote} placeholder="Less spicy, no onion..." style={s.search}/>
      <View style={s.bill}><Bill label="Subtotal" value={money(subtotal)}/><Bill label="Service fee" value={money(fee)}/><View style={s.line}/><Bill label="Total" value={money(total)} strong/></View>
      <TouchableOpacity disabled={busy} style={s.primary} onPress={checkout}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.primaryText}>{token&&online?"Place order":"Place demo order"} · {money(total)}</Text>}</TouchableOpacity>
      <Text style={s.disclaimer}>Demo checkout only. No real payment is processed.</Text>
    </>}
  </>; }

  function Orders() { return <>
    <Text style={s.pageTitle}>My orders</Text><Text style={s.pageSub}>Your order history and status.</Text>
    {!orders.length?<Empty emoji="📦" title="No orders yet" message="Your placed orders will appear here." action="Order food" onPress={()=>setTab("Home")}/>:orders.map(o=><View style={s.orderCard} key={o._id}><View style={s.sectionHead}><Text style={s.orderId}>{o._id?.slice(-8)}</Text><Text style={s.status}>{o.status}</Text></View><Text style={s.muted}>{new Date(o.createdAt || Date.now()).toLocaleString()}</Text><Text style={s.orderItems}>{(o.items||[]).map(i=>`${i.name} × ${i.qty}`).join(" • ")}</Text><View style={s.line}/><Bill label="Order total" value={money(o.total)} strong/></View>)}
  </>; }

  function Profile() { return <>
    <Text style={s.pageTitle}>Your profile</Text><Text style={s.pageSub}>Student account and app settings.</Text>
    {user?<View style={s.profileCard}><View style={s.profileAvatar}><Text style={s.profileAvatarText}>{user.name[0].toUpperCase()}</Text></View><Text style={s.profileName}>{user.name}</Text><Text style={s.muted}>{user.email}</Text><Text style={s.muted}>{user.role==="admin"?"Administrator":"Student"} {user.studentId?`· ${user.studentId}`:""}</Text><TouchableOpacity style={s.outlineBtn} onPress={signOut}><Text style={s.outlineText}>Sign out</Text></TouchableOpacity></View>:<View style={s.authCard}>
      <Text style={s.section}>{authMode==="login"?"Sign in":"Create student account"}</Text>
      {authMode==="register"?<><TextInput style={s.search} placeholder="Full name" value={fullName} onChangeText={setFullName}/><TextInput style={s.search} placeholder="Student ID (optional)" value={studentId} onChangeText={setStudentId}/></>:null}
      <TextInput style={s.search} placeholder="Email address" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail}/>
      <TextInput style={s.search} placeholder="Password (8+ characters)" secureTextEntry value={password} onChangeText={setPassword}/>
      <TouchableOpacity style={s.primary} disabled={busy} onPress={authenticate}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.primaryText}>{authMode==="login"?"Sign in":"Register"}</Text>}</TouchableOpacity>
      <TouchableOpacity onPress={()=>setAuthMode(authMode==="login"?"register":"login")}><Text style={s.switchText}>{authMode==="login"?"New student? Create an account":"Already registered? Sign in"}</Text></TouchableOpacity>
      {!API?<Text style={s.muted}>Backend not configured. Menu browsing and demo checkout work locally.</Text>:null}
    </View>}
    {user?.role==="admin"?<><TouchableOpacity style={s.outlineBtn} onPress={loadAdminOrders}><Text style={s.outlineText}>Load all orders (admin)</Text></TouchableOpacity>{adminOrders.map(o=><View style={s.orderCard} key={o._id}><Text style={s.orderId}>{o.user?.name || "Student"} · {money(o.total)}</Text><Text style={s.muted}>{o.status}</Text><View style={s.adminActions}>{["Preparing","Ready","Collected"].map(st=><TouchableOpacity key={st} style={s.smallBtn} onPress={()=>updateStatus(o._id,st)}><Text style={s.smallBtnText}>{st}</Text></TouchableOpacity>)}</View></View>)}</>:null}
    <View style={s.info}><Text style={s.infoTitle}>About CampusBite</Text><Text style={s.muted}>A student-focused campus canteen ordering application. Browse the menu, place an order and collect it when ready.</Text></View>
  </>; }

  return <SafeAreaView style={s.safe}>
    <StatusBar barStyle="dark-content" backgroundColor="#FFF9F3"/>
    <Header/>
    <View style={s.connection}><View style={[s.dot,{backgroundColor:online?"#299B61":"#D79B38"}]}/><Text style={s.connectionText}>{online?"Connected to canteen server":"Demo mode · backend not connected"}</Text></View>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {tab==="Home"?<Home/>:tab==="Cart"?<Cart/>:tab==="Orders"?<Orders/>:<Profile/>}
    </ScrollView>
    <View style={s.bottom}>
      {[["Home","⌂"],["Cart","🛒"],["Orders","▤"],["Profile","○"]].map(([label,icon])=><TouchableOpacity key={label} onPress={()=>setTab(label)} style={s.navItem}><Text style={[s.navIcon,tab===label&&s.active]}>{icon}</Text><Text style={[s.navLabel,tab===label&&s.active]}>{label}{label==="Cart"&&itemCount?` (${itemCount})`:""}</Text></TouchableOpacity>)}
    </View>
  </SafeAreaView>;
}

function Empty({emoji,title,message,action,onPress}) {
  return <View style={s.empty}><Text style={{fontSize:42,marginBottom:10}}>{emoji}</Text><Text style={s.emptyTitle}>{title}</Text><Text style={s.muted}>{message}</Text><TouchableOpacity style={s.primary} onPress={onPress}><Text style={s.primaryText}>{action}</Text></TouchableOpacity></View>;
}
function Bill({label,value,strong}) { return <View style={s.billRow}><Text style={strong?s.billStrong:s.billLabel}>{label}</Text><Text style={strong?s.billStrong:s.billLabel}>{value}</Text></View>; }

const s=StyleSheet.create({
 safe:{flex:1,backgroundColor:"#FFF9F3"},header:{paddingHorizontal:20,paddingTop:10,paddingBottom:12,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
 brand:{fontSize:24,fontWeight:"900",color:"#25211E"},tagline:{color:"#847B73",marginTop:2,fontSize:12},avatar:{width:40,height:40,borderRadius:20,backgroundColor:"#FCE4D4",alignItems:"center",justifyContent:"center"},avatarText:{color:"#B94E20",fontWeight:"900",fontSize:17},
 connection:{flexDirection:"row",alignItems:"center",paddingHorizontal:20,paddingBottom:8,gap:7},dot:{width:7,height:7,borderRadius:4},connectionText:{fontSize:10,color:"#8A8179"},
 content:{paddingHorizontal:18,paddingBottom:24},hero:{backgroundColor:"#E96732",borderRadius:21,padding:21,marginBottom:17},eyebrow:{color:"#FFE2D1",fontSize:9,fontWeight:"900",letterSpacing:1.3,marginBottom:9},heroTitle:{color:"#fff",fontSize:25,lineHeight:31,fontWeight:"900",maxWidth:300},heroSub:{color:"#FFEBDD",marginTop:7,fontSize:13},
 search:{backgroundColor:"#fff",borderWidth:1,borderColor:"#F0E8E1",borderRadius:12,paddingHorizontal:14,paddingVertical:12,fontSize:13,color:"#292522",marginBottom:13},section:{fontSize:17,color:"#28231F",fontWeight:"900",marginBottom:10},pills:{gap:8,paddingBottom:5},pill:{paddingHorizontal:15,paddingVertical:9,borderRadius:25,backgroundColor:"#fff",borderWidth:1,borderColor:"#F0E8E1"},pillActive:{backgroundColor:"#E96732",borderColor:"#E96732"},pillText:{color:"#716960",fontWeight:"700",fontSize:11},pillTextActive:{color:"#fff"},
 sectionHead:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginTop:17},muted:{color:"#8A8179",fontSize:11},grid:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between",gap:12},foodCard:{backgroundColor:"#fff",borderRadius:16,padding:10,borderWidth:1,borderColor:"#F1EAE3",marginBottom:1},foodArt:{height:94,borderRadius:11,backgroundColor:"#FFF0E5",alignItems:"center",justifyContent:"center",marginBottom:9,position:"relative"},foodEmoji:{fontSize:45},popular:{position:"absolute",top:6,left:6,backgroundColor:"#FFE0CC",color:"#B64C20",fontSize:7,fontWeight:"900",padding:4,borderRadius:4,overflow:"hidden"},foodName:{color:"#2B2622",fontSize:12,fontWeight:"900"},foodDesc:{color:"#91877F",fontSize:9,lineHeight:13,marginTop:4,minHeight:26},foodBottom:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginTop:8},price:{color:"#D95827",fontWeight:"900",fontSize:13},addBtn:{backgroundColor:"#E96732",borderRadius:7,paddingHorizontal:8,paddingVertical:7},addText:{color:"#fff",fontWeight:"900",fontSize:8},
 pageTitle:{color:"#28231F",fontSize:26,fontWeight:"900",marginTop:10},pageSub:{color:"#8A8179",fontSize:12,marginTop:4,marginBottom:18},empty:{backgroundColor:"#fff",borderRadius:17,padding:24,alignItems:"center",marginTop:12,borderWidth:1,borderColor:"#F1EAE3"},emptyTitle:{color:"#28231F",fontSize:17,fontWeight:"900",marginBottom:6},primary:{backgroundColor:"#E96732",borderRadius:11,paddingVertical:14,paddingHorizontal:16,alignItems:"center",marginTop:16},primaryText:{color:"#fff",fontWeight:"900",fontSize:13},
 cartRow:{backgroundColor:"#fff",borderRadius:14,padding:11,flexDirection:"row",alignItems:"center",marginBottom:10,borderWidth:1,borderColor:"#F1EAE3"},cartEmoji:{width:52,height:52,backgroundColor:"#FFF0E5",borderRadius:11,alignItems:"center",justifyContent:"center"},qty:{flexDirection:"row",alignItems:"center",gap:7},qtyBtn:{width:26,height:26,borderRadius:7,backgroundColor:"#FFF0E5",alignItems:"center",justifyContent:"center"},qtyText:{fontSize:18,color:"#D95827",fontWeight:"900"},qtyValue:{fontWeight:"900",color:"#292522"},label:{color:"#403832",fontWeight:"800",fontSize:11,marginBottom:7,marginTop:9},
 bill:{backgroundColor:"#fff",borderRadius:14,padding:15,marginTop:4,borderWidth:1,borderColor:"#F1EAE3"},billRow:{flexDirection:"row",justifyContent:"space-between",paddingVertical:6},billLabel:{color:"#756B63",fontSize:12},billStrong:{color:"#292522",fontWeight:"900",fontSize:15},line:{height:1,backgroundColor:"#F0E8E1",marginVertical:7},disclaimer:{textAlign:"center",color:"#9B9188",fontSize:9,marginTop:9},
 orderCard:{backgroundColor:"#fff",borderRadius:15,padding:15,marginBottom:12,borderWidth:1,borderColor:"#F1EAE3"},orderId:{fontWeight:"900",color:"#292522",fontSize:13},status:{color:"#267A4A",backgroundColor:"#E6F5EA",paddingHorizontal:8,paddingVertical:4,borderRadius:6,overflow:"hidden",fontSize:9,fontWeight:"900"},orderItems:{color:"#5F554D",fontSize:11,lineHeight:18,marginTop:10},
 profileCard:{backgroundColor:"#fff",borderRadius:16,padding:20,alignItems:"center",marginBottom:18,borderWidth:1,borderColor:"#F1EAE3"},profileAvatar:{width:62,height:62,borderRadius:31,backgroundColor:"#FCE4D4",alignItems:"center",justifyContent:"center",marginBottom:9},profileAvatarText:{fontSize:25,fontWeight:"900",color:"#B94E20"},profileName:{fontSize:17,fontWeight:"900",color:"#292522",marginBottom:4},authCard:{backgroundColor:"#fff",borderRadius:16,padding:16,borderWidth:1,borderColor:"#F1EAE3"},switchText:{textAlign:"center",color:"#C45326",fontWeight:"800",fontSize:12,marginTop:15},outlineBtn:{borderWidth:1,borderColor:"#E96732",borderRadius:10,padding:12,alignItems:"center",marginTop:12},outlineText:{color:"#D95827",fontWeight:"900",fontSize:12},info:{backgroundColor:"#FFF0E5",borderRadius:13,padding:15,marginTop:15},infoTitle:{color:"#A94820",fontWeight:"900",marginBottom:6},adminActions:{flexDirection:"row",gap:7,flexWrap:"wrap",marginTop:10},smallBtn:{backgroundColor:"#FFF0E5",padding:8,borderRadius:7},smallBtnText:{color:"#A94820",fontWeight:"800",fontSize:9},
 bottom:{flexDirection:"row",justifyContent:"space-around",backgroundColor:"#fff",borderTopWidth:1,borderTopColor:"#F0E8E1",paddingTop:8,paddingBottom:7},navItem:{alignItems:"center",minWidth:60},navIcon:{fontSize:19,color:"#9B9188"},navLabel:{color:"#9B9188",fontSize:9,fontWeight:"700",marginTop:2},active:{color:"#E96732"}
});
