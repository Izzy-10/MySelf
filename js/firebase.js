/* Firebase: login, Google sign-in, cloud saving, profiles, handles and account deletion. Loaded as a module. */
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail,GoogleAuthProvider,signInWithPopup,deleteUser} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {initializeFirestore,getFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,setDoc,deleteDoc,onSnapshot,getDoc,getDocs,query,where,addDoc,updateDoc,runTransaction} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

/* Paste your Firebase web app config here (Project settings > General > Your apps). */
import {getFunctions,httpsCallable} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";
import {initializeAppCheck,ReCaptchaV3Provider} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-check.js";

/* Optional but recommended: reCAPTCHA v3 site key for Firebase App Check (stops bots on the forms). */
const RECAPTCHA_SITE_KEY="PASTE_RECAPTCHA_V3_SITE_KEY";

const firebaseConfig={
  apiKey:"AIzaSyCXDxAg-6clwtPtMEIXebuK5fAUUo19GuU",
  authDomain:"mutation-soon.firebaseapp.com",
  projectId:"mutation-soon",
  appId:"1:357854600351:web:45b488d122408d36b356aa"
};

const enabled=!/^PASTE/.test(firebaseConfig.apiKey);
const cloud={enabled:enabled,user:null};
window.MySelfCloud=cloud;

if(enabled){
  const app=initializeApp(firebaseConfig);
  if(!/^PASTE/.test(RECAPTCHA_SITE_KEY)){
    if(location.hostname==="localhost")self.FIREBASE_APPCHECK_DEBUG_TOKEN=true;
    initializeAppCheck(app,{provider:new ReCaptchaV3Provider(RECAPTCHA_SITE_KEY),isTokenAutoRefreshEnabled:true});
  }
  const auth=getAuth(app);
  let db;
  try{db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})}
  catch(e){db=getFirestore(app)}
  const ref=(kind)=>collection(db,"users",cloud.user.uid,kind);
  cloud.save=(kind,it)=>setDoc(doc(db,"users",cloud.user.uid,kind,String(it.id)),it);
  cloud.remove=(kind,id)=>deleteDoc(doc(db,"users",cloud.user.uid,kind,String(id)));
  cloud.login=(e,p)=>signInWithEmailAndPassword(auth,e,p);
  cloud.signup=(e,p)=>createUserWithEmailAndPassword(auth,e,p);
  cloud.reset=(e)=>sendPasswordResetEmail(auth,e);
  cloud.google=()=>{const g=new GoogleAuthProvider();g.setCustomParameters({prompt:"select_account"});return signInWithPopup(auth,g)};
  cloud.logout=()=>signOut(auth);
  cloud.getProfile=async(u)=>{const s=await getDoc(doc(db,"profiles",u));return s.exists()?s.data():null};
  cloud.getEndorsements=async(u)=>(await getDocs(query(collection(db,"profiles",u,"endorsements"),where("approved","==",true)))).docs.map(d=>d.data());
  cloud.saveProfile=(p)=>setDoc(doc(db,"profiles",cloud.user.uid),p,{merge:true});
  const fns=()=>getFunctions(app);
  cloud.linkedinConnect=async()=>{const r=await httpsCallable(fns(),"linkedinAuthUrl")();location.href=r.data.url};
  cloud.linkedinDisconnect=()=>httpsCallable(fns(),"linkedinDisconnect")();
  cloud.saveDiaryStyle=(o)=>setDoc(doc(db,"users",cloud.user.uid,"settings","diarystyle"),o);
  cloud.saveBio=(o)=>setDoc(doc(db,"users",cloud.user.uid,"settings","bio"),o);
  cloud.saveCV=(cv)=>setDoc(doc(db,"users",cloud.user.uid,"settings","cv"),cv);
  cloud.resolve=async(u)=>{const k=u.toLowerCase();if(/^[a-z0-9_]{3,20}$/.test(k)){try{const s=await getDoc(doc(db,"handles",k));if(s.exists())return s.data().uid}catch(e){}}return u};
  cloud.claimHandle=(nh,oh)=>runTransaction(db,async(tx)=>{
    const uid=cloud.user.uid;
    if(nh){const r=doc(db,"handles",nh),s=await tx.get(r);if(s.exists()&&s.data().uid!==uid)throw {code:"handle-taken"};if(!s.exists())tx.set(r,{uid})}
    if(oh&&oh!==nh)tx.delete(doc(db,"handles",oh));
  });
  cloud.saveTelegram=(ch)=>setDoc(doc(db,"users",cloud.user.uid,"settings","telegram"),{channel:ch});
  cloud.deleteAccount=async()=>{
    const uid=cloud.user.uid,wipe=async(...path)=>{const s=await getDocs(collection(db,...path));await Promise.all(s.docs.map(d=>deleteDoc(d.ref)))};
    try{await httpsCallable(fns(),"linkedinDisconnect")()}catch(e){}
    await wipe("users",uid,"posts");await wipe("users",uid,"diary");await wipe("users",uid,"settings");
    await wipe("profiles",uid,"endorsements");await wipe("profiles",uid,"messages");
    const pr=await getDoc(doc(db,"profiles",uid));
    if(pr.exists()&&pr.data().handle)await deleteDoc(doc(db,"handles",pr.data().handle));
    await deleteDoc(doc(db,"profiles",uid));
    await deleteUser(auth.currentUser);
  };
  cloud.setTheme=(t)=>setDoc(doc(db,"profiles",cloud.user.uid),{theme:t},{merge:true});
  cloud.addEndorsement=(u,e)=>addDoc(collection(db,"profiles",u,"endorsements"),e);
  cloud.sendMessage=(u,m)=>addDoc(collection(db,"profiles",u,"messages"),m);
  cloud.approve=(id)=>updateDoc(doc(db,"profiles",cloud.user.uid,"endorsements",id),{approved:true});
  cloud.removeSub=(k,id)=>deleteDoc(doc(db,"profiles",cloud.user.uid,k,id));

  let unsubs=[];
  onAuthStateChanged(auth,async(user)=>{
    unsubs.forEach(u=>u());unsubs=[];
    const App=window.MySelfApp;
    if(!user){const had=cloud.user;cloud.user=null;App.authUI(null);if(had)App.clearLocal();return}
    cloud.user=user;App.authUI(user);
    /* Upload what is already on this device first, so nothing is lost. */
    try{
      const uploads=["posts","diary"].flatMap(k=>App.local(k).map(it=>cloud.save(k,it)));
      await Promise.race([Promise.all(uploads),new Promise(res=>setTimeout(res,8000))]);
    }catch(err){
      App.syncStatus("Signed in, but cloud saving failed ("+(err.code||"error")+"). Check your Firestore rules. Your data stays on this device.");
      return;
    }
    unsubs.push(onSnapshot(doc(db,"users",user.uid,"settings","telegram"),(s)=>App.setTelegram(s.exists()?s.data().channel:""),()=>{}));
    unsubs.push(onSnapshot(doc(db,"users",user.uid,"settings","linkedin"),(s)=>App.setLinkedIn(s.exists()?s.data():null),()=>{}));
    unsubs.push(onSnapshot(doc(db,"users",user.uid,"settings","diarystyle"),(s)=>{if(s.exists())App.setDiaryStyle(s.data())},()=>{}));
    unsubs.push(onSnapshot(doc(db,"users",user.uid,"settings","bio"),(s)=>{if(s.exists())App.setBio(s.data())},()=>{}));
    unsubs.push(onSnapshot(doc(db,"users",user.uid,"settings","cv"),(s)=>{if(s.exists())App.setCV(s.data())},()=>{}));
    unsubs.push(onSnapshot(doc(db,"profiles",user.uid),(s)=>App.setProfile(s.exists()?s.data():null),()=>{}));
    ["endorsements","messages"].forEach(k=>unsubs.push(onSnapshot(collection(db,"profiles",user.uid,k),(snap)=>App.setOwner(k,snap.docs.map(d=>({id:d.id,...d.data()}))),()=>{})));
    ["posts","diary"].forEach(kind=>{
      unsubs.push(onSnapshot(ref(kind),(snap)=>{
        App.setList(kind,snap.docs.map(d=>d.data()));
        App.syncStatus("Signed in as "+user.email+". Your calendar and diary sync across devices.");
      },(err)=>App.syncStatus("Could not read from your account ("+(err.code||"error")+"). Your data stays on this device.")));
    });
  });
  const pubUid=new URLSearchParams(location.search).get("u");
  if(pubUid){(async()=>{
    try{const uid=await cloud.resolve(pubUid);window.MySelfApp.setPubUid(uid);const [p,l]=await Promise.all([cloud.getProfile(uid),cloud.getEndorsements(uid)]);window.MySelfApp.renderPublic(p,l)}
    catch(e){window.MySelfApp.renderPublic(null,[])}
  })()}
}else if(new URLSearchParams(location.search).get("u")){window.MySelfApp.renderPublic(null,[])}
