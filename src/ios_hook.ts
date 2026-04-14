"use strict";

// 列出已加载模块
// const modules = Process.enumerateModules();

// 列出模块导出地址
// const exports = Module.enumerateExports(module);

// hexdump
// console.log(hexdump(libc,{
//     offset:0,
//     length:64,
//     header:true,
//     ansi:true
// }));

// so打印堆栈
// console.log(' called from:\n' + Thread.backtrace(this.context, Backtracer.ACCURATE).map(DebugSymbol.fromAddress).join('\n') + '\n');

// java层打印堆栈
// console.log(Java.use("android.util.Log").getStackTraceString(Java.use("java.lang.Throwable").$new()));


/*if (ObjC.available) {
    let className = "NSURL";
    let funcName = "+ URLWithString:";
    let hook = eval('ObjC.classes.' + className + '["' + funcName + '"]');
    Interceptor.attach(hook.implementation, {
        onEnter: function(args){

            let className = ObjC.Object(args[0]);
            let methodName = args[1];
            let urlString = ObjC.Object(args[2]);

            console.log("className: " + className.toString());
            console.log("methodName: " + methodName.readUtf8String());
            console.log("urlString: " + urlString.toString());
            console.log("-----------------------------------------");

            urlString = ObjC.classes.NSString.stringWithString_("http://www.baidu.com")
            console.log("newUrlString: " + urlString.toString());
            console.log("-----------------------------------------");

        },
        onLeave: function(retval) {

            console.log("[*] Class Name: " + className);
            console.log("[*] Method Name: " + funcName);
            console.log("\t[-] Type of return value: " + typeof retval);
            console.log("\t[-] Original Return Value: " + retval);
        }
    });
}*/

// hook libc 打开文件操作
function hookCreateFile(pathList: Array<string>) {
    const targetAddr = Module.findExportByName(null, 'open');
    if (targetAddr) {
        console.log(`name: open addr: ${targetAddr}`);

        try {
            Interceptor.attach(targetAddr, {
                onEnter: function (args) {
                    let path = args[0].readUtf8String();
                    if (path) {
                        if (pathList.length > 0) {
                            let isTargetPath = false;
                            for (const pathStr of pathList) {
                                if (path.indexOf(pathStr) !== -1) {
                                    isTargetPath = true;
                                }
                            }

                            if (isTargetPath) {
                                console.log(`path: ${path}`);
                                console.log(' called from:\n' + Thread.backtrace(this.context, Backtracer.ACCURATE).map(DebugSymbol.fromAddress).join('\n') + '\n');
                            }
                        } else {
                            console.log(`path: ${path}`);
                        }
                    }
                },
                onLeave: function (retval) {
                    // console.log(`retval: ${retval}`);
                }
            })
        } catch (e) {
            console.log(`error: ${e}`);
        }
    }
}

function printBinaryData(addr: ArrayBuffer | NativePointerValue, dataSize: number) {
    console.log(hexdump(addr, {
        offset: 0,
        length: dataSize,
        header: true,
        ansi: true
    }));
}

function hookWeChat() {
    try {
        if (ObjC.available) {
            // -[WCTHandle extractValueAtIndex:toColumnBindingHolder:ofObject:]
            // 设置二进制字段值
            let className = "WCTHandle";
            let funcName = "- extractValueAtIndex:toColumnBindingHolder:ofObject:";

            // -[DBMessage setMessage:]
            className = "DBMessage";
            funcName = "- setMessage:";

            // dataWithContentsOfFile:
            className = "NSData";
            funcName = "+ dataWithContentsOfFile:";

            const ocMethod = eval('ObjC.classes.' + className + '["' + funcName + '"]');
            let targetAddr = ocMethod.implementation;

            const module = Process.findModuleByName('WeChat');
            if (module) {
                console.log(`module base: ${module.base}`);

                // targetAddr = null;
                // const modules = Process.enumerateModules();
                // for (const module of modules) {
                //     targetAddr = module.findExportByName('CCCrypt');
                //     if (targetAddr) {
                //         console.log(`found ${targetAddr} module: ${module.name}`);
                //         break;
                //     }
                // }

                // targetAddr = module.base.add(0x1114B78C);
                targetAddr = module.base.add(0x111ED438);

                if (targetAddr) {
                    Interceptor.attach(targetAddr, {
                        onEnter: function (args) {
                            let data = args[0].add(8).readPointer();
                            let dataSize = args[0].add(16).readU64();
                            console.log(`data: ${data} dataSize: ${dataSize}`);
                            // printBinaryData(data, dataSize);

                            // let self = new ObjC.Object(args[0]);  // 当前对象
                            // let methodName = args[1];
                            // console.log(`obj: ${self.toString()} methodName: ${methodName.readUtf8String()}`);

                            // let path = ObjC.Object(args[2]).toString();
                            // if (path.endsWith('.zstd')) {
                            //     console.log(`path: ${path}`);
                            // }

                            // if (args[1].toUInt32() === 5) {
                            //     let data = args[2].add(8).readPointer();
                            //     let dataSize = args[2].add(16).readU64();
                            //     console.log(`data: ${data} dataSize: ${dataSize}`);
                            //     // printBinaryData(data, dataSize);
                            //     console.log(' called from:\n' + Thread.backtrace(this.context, Backtracer.ACCURATE).map(DebugSymbol.fromAddress).join('\n') + '\n');
                            //     console.log('============================================');
                            // }
                        },
                        onLeave: function (retval) {
                            // console.log(`x0: ${this.context.x0} base: ${module.base}`);
                            // console.log(ObjC.Object(retval).toString());

                            // if (str.indexOf('DBMessage:') !== -1) {
                            //     console.log(`ret: ${str}`);
                            //     console.log(' called from:\n' + Thread.backtrace(this.context, Backtracer.ACCURATE).map(DebugSymbol.fromAddress).join('\n') + '\n');
                            // }
                        }
                    });
                }
            }
        }
    } catch (e) {
        console.log(`error: ${e}`);
    }
}

function hookTencentYuanbao() {
    try {
        if (ObjC.available) {
            let targetAddr = null;
            
            // const modules = Process.enumerateModules();
            // for (const module of modules) {
            //     console.log(`name: ${module.name}`);
            // }

            // const module = Process.findModuleByName('AigcBot_iOS');
            // if (module) {
            //     targetAddr = module.base.add(0xF67FAC);
            // }

            // -[HYServerApi conversionAddressResourceId:success:failure:]
            let className = "HYServerApi";
            let funcName = "- conversionAddressResourceId:success:failure:";

            const ocMethod = eval('ObjC.classes.' + className + '["' + funcName + '"]');
            targetAddr = ocMethod.implementation;
            console.log(`targetAddr: ${targetAddr}`);

            if (targetAddr) {
                Interceptor.attach(targetAddr, {
                    onEnter: function (args) {
                        // let obj = new ObjC.Object(args[2]);
                        // if (obj) {
                        //     console.log(`arg[2]: ${obj}`);
                        // }
                        console.log(' called from:\n' + Thread.backtrace(this.context, Backtracer.ACCURATE).map(DebugSymbol.fromAddress).join('\n') + '\n');
                    },
                    onLeave: function (retval) {
                        // let obj = new ObjC.Object(retval);
                        // if (obj) {
                        //     console.log(`retval: ${obj}`);
                        // }
                    }
                });
            }
        }
    } catch (e) {
        console.log(`error: ${e}`);
    }
}

setImmediate(() => {
    hookCreateFile(['1d91232e1cbb54703452bee78f2c469e', '55f7a05732cd82d84ec4d4a8750a3ec2']);
    // hookTencentYuanbao();
});