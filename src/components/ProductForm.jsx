 import React, { useState, useEffect, useRef } from 'react';
import { Button, Input, Upload, Form, message, Row, Col, Select, Space, Alert } from 'antd';
import { PlusOutlined, UsbOutlined, ScanOutlined, DollarOutlined } from '@ant-design/icons';
import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { db } from '../firebase';
import { doc, setDoc, serverTimestamp, updateDoc, getDoc, deleteDoc } from 'firebase/firestore';

const ProductForm = ({ initialData, onSuccess, onCancel }) => {
  const [form] = Form.useForm();
  const [mainImage, setMainImage] = useState(null);
  const [secondaryImages, setSecondaryImages] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const idInputRef = useRef(null);
  
  // Live profit preview
  const [costPrice, setCostPrice] = useState(initialData?.costPrice || 0);
  const [sellingPrice, setSellingPrice] = useState(initialData?.price || 0);
  
  // Barcode reader state
  const [isSerialSupported, setIsSerialSupported] = useState(false);
  const [selectedPort, setSelectedPort] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [reader, setReader] = useState(null);
  const [lastScannedBarcode, setLastScannedBarcode] = useState('');

  useEffect(() => {
    setIsSerialSupported('serial' in navigator);
  }, []);

  useEffect(() => {
    if (!initialData && idInputRef.current) {
      setTimeout(() => {
        idInputRef.current?.focus();
      }, 100);
    }
  }, [initialData]);

  useEffect(() => {
    if (initialData) {
      form.setFieldsValue({
        id: initialData.id,
        title: initialData.title,
        price: initialData.price,
        costPrice: initialData.costPrice || 0,
        discount: initialData.discount,
        category: initialData.category,
        description: initialData.description,
        quantity: initialData.quantity,
        size: initialData.size,
        location: initialData.location,
      });
      setCostPrice(initialData.costPrice || 0);
      setSellingPrice(initialData.price || 0);
    }
  }, [initialData, form]);

  const profitAmount = sellingPrice - costPrice;
  const profitPercentage = costPrice > 0 ? (profitAmount / costPrice) * 100 : 0;

  const connectToScanner = async () => {
    if (!isSerialSupported) {
      message.error('Web Serial API is not supported in this browser. Please use Chrome or Edge, or enter barcode manually.');
      return;
    }
    try {
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 9600 });
      setSelectedPort(port);
      setIsConnected(true);
      message.success('Barcode reader connected. Ready to scan.');
      const textDecoder = new TextDecoderStream();
      const readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
      const readerStream = textDecoder.readable.getReader();
      setReader(readerStream);
      readLoop(readerStream);
    } catch (error) {
      console.error('Error connecting to barcode reader:', error);
      message.error('Failed to connect to barcode reader. Please try again.');
    }
  };

  const readLoop = async (readerStream) => {
    setIsScanning(true);
    try {
      let buffer = '';
      while (true) {
        const { value, done } = await readerStream.read();
        if (done) break;
        buffer += value;
        if (value.includes('\n') || value.includes('\r')) {
          const barcode = buffer.trim();
          if (barcode) {
            form.setFieldsValue({ id: barcode });
            setLastScannedBarcode(barcode);
            message.success(`Scanned: ${barcode}`);
            buffer = '';
          }
        }
      }
    } catch (error) {
      console.error('Error reading from scanner:', error);
    } finally {
      setIsScanning(false);
    }
  };

  const disconnectScanner = async () => {
    if (reader) {
      await reader.cancel();
      setReader(null);
    }
    if (selectedPort) {
      await selectedPort.close();
      setSelectedPort(null);
    }
    setIsConnected(false);
    setIsScanning(false);
    message.info('Barcode reader disconnected.');
  };

  const handleSave = async () => {
    setLoading(true);
    const values = await form.validateFields();
    const storage = getStorage();

    try {
      const newId = values.id;
      const originalId = initialData?.id;

      if (newId !== originalId) {
        const idDoc = await getDoc(doc(db, 'products', newId));
        if (idDoc.exists()) {
          message.error(`A product with ID "${newId}" already exists. Please scan or enter a unique barcode.`);
          setLoading(false);
          return;
        }
      }

      // Upload main image
      let mainImageUrl = initialData?.image || null;
      if (mainImage) {
        const mainImageRef = ref(storage, `products/${mainImage.name}`);
        const mainUploadTask = await uploadBytesResumable(mainImageRef, mainImage);
        mainImageUrl = await getDownloadURL(mainUploadTask.ref);
        if (initialData?.image && initialData.image !== mainImageUrl) {
          try {
            const oldImageRef = ref(storage, initialData.image);
            await deleteObject(oldImageRef);
          } catch (e) { console.warn('Old image delete failed', e); }
        }
      }

      // Upload secondary images
      let secondaryImageUrls = initialData?.images || [];
      if (secondaryImages.length > 0) {
        const newUrls = await Promise.all(
          secondaryImages.map(async (file) => {
            const imageRef = ref(storage, `products/${file.name}`);
            const uploadTask = await uploadBytesResumable(imageRef, file);
            return await getDownloadURL(uploadTask.ref);
          })
        );
        secondaryImageUrls = [...secondaryImageUrls, ...newUrls];
      }

      // Upload video
      let videoUrl = initialData?.video || null;
      if (videoFile) {
        const videoRef = ref(storage, `products/${videoFile.name}`);
        const videoUploadTask = await uploadBytesResumable(videoRef, videoFile);
        videoUrl = await getDownloadURL(videoUploadTask.ref);
        if (initialData?.video && initialData.video !== videoUrl) {
          try {
            const oldVideoRef = ref(storage, initialData.video);
            await deleteObject(oldVideoRef);
          } catch (e) { console.warn('Old video delete failed', e); }
        }
      }

      const productData = {
        title: values.title,
        price: values.price,
        costPrice: values.costPrice || 0,
        discount: values.discount || 0,
        category: values.category,
        description: values.description,
        quantity: values.quantity,
        size: values.size,
        location: values.location,
        image: mainImageUrl,
        images: secondaryImageUrls,
        video: videoUrl,
        timestamp: serverTimestamp(),
      };

      if (initialData) {
        if (newId === originalId) {
          const productRef = doc(db, 'products', originalId);
          await updateDoc(productRef, productData);
          message.success('Product updated successfully!');
        } else {
          const newProductRef = doc(db, 'products', newId);
          await setDoc(newProductRef, productData);
          await deleteDoc(doc(db, 'products', originalId));
          message.success('Product ID changed and data saved!');
        }
      } else {
        const productRef = doc(db, 'products', newId);
        await setDoc(productRef, productData);
        message.success('Product created successfully!');
      }

      form.resetFields();
      setMainImage(null);
      setSecondaryImages([]);
      setVideoFile(null);
      onSuccess?.();
    } catch (error) {
      console.error('Error saving product:', error);
      message.error('Failed to save product.');
    } finally {
      setLoading(false);
    }
  };

  // Light theme styles
  const labelStyle = { color: '#374151' };
  const inputStyle = {
    background: '#ffffff',
    borderColor: '#d1d5db',
    color: '#1f2937',
  };
  const textAreaStyle = {
    background: '#ffffff',
    borderColor: '#d1d5db',
    color: '#1f2937',
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <Form form={form} layout="vertical" onFinish={handleSave}>
        <Row gutter={[16, 16]}>
          {/* Barcode Reader Control Section */}
          <Col xs={24}>
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-2">
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <div className="flex items-center justify-between">
                  <span style={{ color: '#374151', fontWeight: 'bold' }}>
                    <UsbOutlined /> Barcode Reader
                  </span>
                  {!isConnected ? (
                    <Button
                      type="primary"
                      icon={<UsbOutlined />}
                      onClick={connectToScanner}
                      disabled={!isSerialSupported}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Connect Scanner
                    </Button>
                  ) : (
                    <Button danger onClick={disconnectScanner}>
                      Disconnect
                    </Button>
                  )}
                </div>
                {!isSerialSupported && (
                  <Alert
                    message="Web Serial API not supported"
                    description="Your browser does not support direct connection to barcode readers. Please enter barcode manually in the Product ID field below."
                    type="warning"
                    showIcon
                  />
                )}
                {isConnected && (
                  <Alert
                    message="Scanner connected"
                    description={isScanning ? "Listening for barcodes... Scan now." : "Ready to scan"}
                    type="success"
                    showIcon
                  />
                )}
                {lastScannedBarcode && (
                  <div style={{ color: '#6b7280' }}>
                    Last scanned: <strong>{lastScannedBarcode}</strong>
                  </div>
                )}
              </Space>
            </div>
          </Col>

          {/* Product ID / Barcode */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="id"
              label={<span style={labelStyle}>Product ID / Barcode</span>}
              rules={[
                { required: true, message: 'Product ID / Barcode is required' },
                { pattern: /^[a-zA-Z0-9_-]+$/, message: 'Only letters, numbers, underscores and hyphens allowed' }
              ]}
              extra={<span style={{ color: '#6b7280' }}>Scan with connected reader or enter manually</span>}
            >
              <Input
                ref={idInputRef}
                style={inputStyle}
                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                placeholder="e.g. 1234567890"
                autoComplete="off"
                prefix={<ScanOutlined />}
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="title"
              label={<span style={labelStyle}>Title</span>}
              rules={[{ required: true }]}
            >
              <Input style={inputStyle} className="border-gray-300" />
            </Form.Item>
          </Col>

          {/* Buying Price */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="costPrice"
              label={<span style={labelStyle}>Buying Price (Cost)</span>}
              rules={[{ required: true, message: 'Buying price is required' }]}
            >
              <Input 
                type="number" 
                style={inputStyle} 
                className="border-gray-300" 
                prefix={<DollarOutlined />}
                onChange={(e) => setCostPrice(parseFloat(e.target.value) || 0)}
              />
            </Form.Item>
          </Col>

          {/* Selling Price */}
          <Col xs={24} sm={12}>
            <Form.Item
              name="price"
              label={<span style={labelStyle}>Selling Price</span>}
              rules={[{ required: true, message: 'Selling price is required' }]}
              extra={sellingPrice < costPrice ? <span style={{ color: '#ef4444' }}>Selling price should be ≥ buying price</span> : null}
            >
              <Input 
                type="number" 
                style={inputStyle} 
                className="border-gray-300" 
                prefix={<DollarOutlined />}
                onChange={(e) => setSellingPrice(parseFloat(e.target.value) || 0)}
              />
            </Form.Item>
          </Col>

          {/* Profit Preview Card */}
          <Col xs={24}>
            <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
              <div className="flex justify-between items-center">
                <span style={{ color: '#374151' }}>Profit Preview:</span>
                <div>
                  <span className={`font-bold ${profitAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {profitAmount >= 0 ? `+ KSh ${profitAmount.toLocaleString()}` : `- KSh ${Math.abs(profitAmount).toLocaleString()}`}
                  </span>
                  <span className="text-gray-500 ml-3">
                    ({profitPercentage >= 0 ? `${profitPercentage.toFixed(2)}%` : `${profitPercentage.toFixed(2)}%`})
                  </span>
                </div>
              </div>
              {sellingPrice < costPrice && (
                <div style={{ color: '#ef4444', fontSize: '12px', marginTop: '5px' }}>
                  ⚠️ Selling price is less than buying price → negative profit
                </div>
              )}
            </div>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="discount"
              label={<span style={labelStyle}>Discount (%)</span>}
            >
              <Input type="number" style={inputStyle} className="border-gray-300" />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="category"
              label={<span style={labelStyle}>Category</span>}
              rules={[{ required: true }]}
            >
              <Input style={inputStyle} className="border-gray-300" />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="quantity"
              label={<span style={labelStyle}>Quantity</span>}
              rules={[{ required: true }]}
            >
              <Input type="number" style={inputStyle} className="border-gray-300" />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="size"
              label={<span style={labelStyle}>Size</span>}
            >
              <Input style={inputStyle} className="border-gray-300" />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item
              name="location"
              label={<span style={labelStyle}>Location</span>}
            >
              <Input style={inputStyle} className="border-gray-300" />
            </Form.Item>
          </Col>

          <Col xs={24}>
            <Form.Item
              name="description"
              label={<span style={labelStyle}>Description</span>}
            >
              <Input.TextArea rows={4} style={textAreaStyle} className="border-gray-300" />
            </Form.Item>
          </Col>

          <Col xs={24}>
            <Form.Item label={<span style={labelStyle}>Main Image</span>}>
              <Upload
                beforeUpload={(file) => {
                  setMainImage(file);
                  return false;
                }}
                maxCount={1}
                listType="picture-card"
                defaultFileList={initialData?.image ? [{ uid: '-1', name: 'current', url: initialData.image }] : []}
                onRemove={() => setMainImage(null)}
                className="light-upload"
              >
                <div>
                  <PlusOutlined />
                  <div style={{ marginTop: 8 }}>Upload</div>
                </div>
              </Upload>
            </Form.Item>
          </Col>

          <Col xs={24}>
            <Form.Item 
              label={<span style={labelStyle}>Secondary Images (Optional)</span>}
              extra={<span style={{ color: '#6b7280' }}>You can add multiple images – not required</span>}
            >
              <Upload
                beforeUpload={(file) => {
                  setSecondaryImages((prev) => [...prev, file]);
                  return false;
                }}
                multiple
                listType="picture-card"
                defaultFileList={initialData?.images?.map((url, i) => ({ uid: `-${i}`, name: `image-${i}`, url })) || []}
                onRemove={(file) => {
                  setSecondaryImages(prev => prev.filter(f => f.name !== file.name));
                }}
                className="light-upload"
              >
                <div>
                  <PlusOutlined />
                  <div style={{ marginTop: 8 }}>Upload</div>
                </div>
              </Upload>
            </Form.Item>
          </Col>

          <Col xs={24}>
            <Form.Item label={<span style={labelStyle}>Video</span>}>
              <Upload
                beforeUpload={(file) => {
                  setVideoFile(file);
                  return false;
                }}
                maxCount={1}
                accept="video/*"
                listType="picture-card"
                defaultFileList={initialData?.video ? [{ uid: '-1', name: 'current video', url: initialData.video }] : []}
                onRemove={() => setVideoFile(null)}
                className="light-upload"
              >
                <div>
                  <PlusOutlined />
                  <div style={{ marginTop: 8 }}>Upload</div>
                </div>
              </Upload>
            </Form.Item>
          </Col>
        </Row>
        <div className="flex justify-end gap-3 mt-6">
          <Button onClick={onCancel} className="bg-gray-200 text-gray-700 hover:bg-gray-300 border-gray-300">
            Cancel
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
          >
            {loading ? 'Saving...' : initialData ? 'Update Product' : 'Create Product'}
          </Button>
        </div>
      </Form>

      <style>{`
        .light-upload .ant-upload {
          background-color: #f9fafb !important;
          border-color: #d1d5db !important;
        }
        .light-upload .ant-upload-list-item {
          background-color: #f9fafb !important;
          border-color: #d1d5db !important;
        }
      `}</style>
    </div>
  );
};

export default ProductForm;