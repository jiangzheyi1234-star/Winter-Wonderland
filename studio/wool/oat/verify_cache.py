"""Independent decoding and interpolation test for 7- and 8-window coat fields."""
from pathlib import Path
from hashlib import sha256
import sys, base64, json
import numpy as np

def verify(source,target):
    raw=Path(source).read_bytes()
    doc=json.loads(raw)
    ash=doc.get('cut',{}).get('id','ash')=='ash'
    js=Path(target).read_text(encoding='ascii').strip().splitlines()[-1]
    assert js.startswith('window.'+('snowWoolFields=' if ash else 'snowOatFields=')) and js.endswith(';')
    obj=json.loads(js.split('=',1)[1][:-1])
    sha=sha256(raw).hexdigest()
    assert obj['source']==sha and obj['scale']==.000125
    names=['walk','run','brake','rise','fall','land','flight','rest']
    num=len(obj['clips'])
    assert num in (7,8) and obj['clips']==names[:num]
    intervals=[(105,158),(181,249),(254,264),(429,442),(454,464),(468,481),(580,629),(42,70)]
    report={'source':sha,'sha256':sha256(Path(target).read_bytes()).hexdigest(),'clips':obj['clips']}
    for part in ('body','right','left'):
        body=part=='body'
        rows,cols=(14,24) if body else (12,12)
        b=base64.b64decode(obj[part],validate=True)
        v=np.frombuffer(b,dtype=np.int8).reshape(num,rows,cols,3)*1000.*obj['scale']
        src=doc['parts'][part]
        param=np.asarray(src['rows'])
        field=np.asarray(src['disp'])
        assert field.shape==(630,len(param),cols,3)
        if body:
            # The engine queries the body lattice by reference height.
            # Invert that lookup directly rather than reusing the exporter.
            param=1.207-np.where(param<0,param*(.313/.636),param*.393)
            param=-param
            wanted=[-1.43+i*(1.43-.814)/(rows-1) for i in range(rows)]
        else:
            wanted=[-1.164+i*1.930/(rows-1) for i in range(rows)]
        assert all(np.diff(param)>0)
        check=np.empty_like(v)
        for i,p in enumerate(wanted):
            j=max(1,min(len(param)-1,np.searchsorted(param,p)))
            t=np.clip((p-param[j-1])/(param[j]-param[j-1]),0,1)
            for k,(a,b) in enumerate(intervals[:num]):
                check[k,i]=((1-t)*field[a:b,j-1]+t*field[a:b,j]).sum(axis=0)/(b-a)
        err=np.max(np.abs(v-check))
        assert err<=.06250001
        vals=np.linalg.norm(v,axis=-1)
        peaks=vals.max(axis=(1,2))
        assert min(peaks)>.05
        report[part]={'shape':list(v.shape),'maxQuantizationErrorMm':float(err),
                      'peakVectorMm':peaks.round(5).tolist()}
    return report

if __name__=='__main__':
    report=verify(*sys.argv[1:3])
    text=json.dumps(report,indent=2)
    if len(sys.argv)==4:Path(sys.argv[3]).write_text(text,encoding='ascii')
    print(text)
