export namespace main {
	
	export class ExportJob {
	    id: string;
	    fileName: string;
	    status: string;
	    progress: number;
	    errorMsg?: string;
	    outputPath: string;
	    startTime: number;
	    endTime: number;
	    targetSize: number;
	    actualSize?: number;
	    // Go type: time
	    createdAt: any;
	
	    static createFrom(source: any = {}) {
	        return new ExportJob(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.fileName = source["fileName"];
	        this.status = source["status"];
	        this.progress = source["progress"];
	        this.errorMsg = source["errorMsg"];
	        this.outputPath = source["outputPath"];
	        this.startTime = source["startTime"];
	        this.endTime = source["endTime"];
	        this.targetSize = source["targetSize"];
	        this.actualSize = source["actualSize"];
	        this.createdAt = this.convertValues(source["createdAt"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ExportPreferences {
	    preset: string;
	    targetSize: number;
	
	    static createFrom(source: any = {}) {
	        return new ExportPreferences(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.preset = source["preset"];
	        this.targetSize = source["targetSize"];
	    }
	}
	export class VideoFile {
	    name: string;
	    path: string;
	    size: number;
	    // Go type: time
	    modifiedTime: any;
	
	    static createFrom(source: any = {}) {
	        return new VideoFile(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.path = source["path"];
	        this.size = source["size"];
	        this.modifiedTime = this.convertValues(source["modifiedTime"], null);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class VideoFileData {
	    url: string;
	    fileName: string;
	
	    static createFrom(source: any = {}) {
	        return new VideoFileData(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.url = source["url"];
	        this.fileName = source["fileName"];
	    }
	}

}

