import React, {lazy, Suspense} from 'react';
export default function dynamic(loader:()=>Promise<any>, options:any={}) {
 const Component=lazy(async()=>{const m=await loader();return {default:m.default??m};});
 return function Dynamic(props:any) {const Loading=options.loading;return <Suspense fallback={Loading?<Loading/>:null}><Component {...props}/></Suspense>;};
}
