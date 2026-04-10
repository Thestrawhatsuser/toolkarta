import pandas as pd
import sys

path = "data/dataset_0001.parquet"
df = pd.read_parquet(path)

print("=== COLUMNS ===")
print(df.columns.tolist())

print("\n=== DTYPES ===")
print(df.dtypes)

print("\n=== SHAPE ===")
print(df.shape)

print("\n=== FIRST ROW (non-binary) ===")
for col in df.columns:
    val = df[col].iloc[0]
    if isinstance(val, (bytes, bytearray)):
        print(f"  {col}: <bytes, len={len(val)}>")
    elif isinstance(val, dict):
        print(f"  {col}: dict keys={list(val.keys())}")
        for k, v in val.items():
            if isinstance(v, (bytes, bytearray)):
                print(f"    {k}: <bytes, len={len(v)}>")
            else:
                print(f"    {k}: {v}")
    else:
        print(f"  {col}: {val}")
